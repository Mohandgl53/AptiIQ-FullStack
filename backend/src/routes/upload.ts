import { Router, Request, Response } from 'express';
import { unlink } from 'node:fs/promises';
import { v2 as cloudinary } from 'cloudinary';
import { authenticate } from '../middleware/auth.js';
import { profileImageUpload, upload, validateUploadedFile } from '../config/upload.js';
import { successResponse, errorResponse } from '../utils/response.js';
import { logger } from '../config/logger.js';
import { prisma } from '../config/database.js';

const router = Router();

router.post('/profile-image', authenticate, profileImageUpload.single('file'), async (req: Request, res: Response) => {
  let uploadedPublicId: string | undefined;
  const tempPath = req.file?.path;
  try {
    if (!req.file) return res.status(400).json(errorResponse('No image uploaded'));
    if (!(await validateUploadedFile(req.file))) {
      return res.status(415).json(errorResponse('The uploaded image content does not match its file type.'));
    }

    const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
    if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
      return res.status(503).json(errorResponse('Profile image storage is not configured.'));
    }
    cloudinary.config({
      cloud_name: CLOUDINARY_CLOUD_NAME,
      api_key: CLOUDINARY_API_KEY,
      api_secret: CLOUDINARY_API_SECRET,
      secure: true,
    });
    const userId = (req as any).user?.userId as string | undefined;
    if (!userId) return res.status(401).json(errorResponse('Authentication required'));

    const previousImages = await prisma.$queryRaw<Array<{ profile_picture_public_id: string | null }>>`
      SELECT profile_picture_public_id FROM users WHERE id = ${userId} LIMIT 1
    `;
    if (!previousImages.length) throw new Error('Profile not found.');

    const uploaded = await cloudinary.uploader.upload(req.file.path, {
      folder: 'aptiiq/profiles',
      public_id: `profile-${userId}-${Date.now()}`,
      resource_type: 'image',
      transformation: [{ width: 512, height: 512, crop: 'limit', quality: 'auto', fetch_format: 'auto' }],
    });
    uploadedPublicId = uploaded.public_id;
    if (!uploaded.secure_url || !uploaded.public_id) {
      throw new Error('Cloudinary did not return a secure URL and public ID for the uploaded image.');
    }

    await prisma.$executeRaw`
      UPDATE users
      SET profile_picture_url = ${uploaded.secure_url}, profile_picture_public_id = ${uploaded.public_id}, updated_at = NOW()
      WHERE id = ${userId}
    `;

    const previousPublicId = previousImages[0].profile_picture_public_id;
    if (previousPublicId && previousPublicId !== uploaded.public_id) {
      try {
        await cloudinary.uploader.destroy(previousPublicId, { resource_type: 'image', invalidate: true });
      } catch (error) {
        logger.warn('Replaced profile image could not be removed from Cloudinary', { userId, error });
      }
    }

    logger.info('Profile image stored in Cloudinary', { userId, publicId: uploaded.public_id });
    return res.json(successResponse({
      fileUrl: uploaded.secure_url,
      fileName: req.file.originalname,
      size: req.file.size,
      mimeType: req.file.mimetype,
    }, 'Profile image updated successfully'));
  } catch (err: any) {
    if (uploadedPublicId) {
      try {
        if (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET) {
          cloudinary.config({
            cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
            api_key: process.env.CLOUDINARY_API_KEY,
            api_secret: process.env.CLOUDINARY_API_SECRET,
            secure: true,
          });
          await cloudinary.uploader.destroy(uploadedPublicId, { resource_type: 'image', invalidate: true });
        }
      } catch (cleanupError) {
        logger.warn('Failed to clean up an unlinked Cloudinary profile image', { error: cleanupError });
      }
    }
    // Keep Cloudinary's actionable response details in server logs. Logging the
    // SDK error object alone can omit the response body/header and leave only
    // an unhelpful "UnexpectedResponse - 403" message. Never log request config
    // or credentials here.
    const cloudinaryResponseHeaders = err?.response?.headers;
    const cloudinaryErrorHeader = typeof cloudinaryResponseHeaders?.get === 'function'
      ? cloudinaryResponseHeaders.get('x-cld-error')
      : cloudinaryResponseHeaders?.['x-cld-error'] ?? cloudinaryResponseHeaders?.['X-Cld-Error'];
    logger.error('Profile image upload failed', {
      error: {
        name: err?.name,
        message: err?.message,
        http_code: err?.http_code,
        cloudinary_message: err?.response?.data?.error?.message ?? err?.response?.data?.message,
        cloudinary_error_header: cloudinaryErrorHeader,
      },
      userId: (req as any).user?.userId,
    });
    return res.status(502).json(errorResponse('Profile image upload failed. Please try again.'));
  } finally {
    if (tempPath) await unlink(tempPath).catch(() => undefined);
  }
});

// Upload a file — returns the URL and original filename
router.post('/', authenticate, upload.single('file'), async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json(errorResponse('No file uploaded'));
    }

    if (!(await validateUploadedFile(req.file))) {
      await unlink(req.file.path).catch(() => undefined);
      return res.status(415).json(errorResponse('The uploaded file content does not match its declared file type.'));
    }

    const fileUrl = `/uploads/${req.file.filename}`;
    const fileName = req.file.originalname;

    logger.info('File uploaded', {
      filename: req.file.filename,
      originalname: fileName,
      size: req.file.size,
      userId: (req as any).user?.userId,
    });

    res.json(successResponse({
      fileUrl,
      fileName,
      size: req.file.size,
      mimeType: req.file.mimetype,
    }, 'File uploaded successfully'));
  } catch (err: any) {
    if (req.file?.path) await unlink(req.file.path).catch(() => undefined);
    res.status(400).json(errorResponse(err.message || 'Upload failed'));
  }
});

// Error handler for multer errors
router.use(async (err: any, req: Request, res: Response, _next: any) => {
  if (req.file?.path) await unlink(req.file.path).catch(() => undefined);
  if (err.code === 'LIMIT_FILE_SIZE') {
    const maxSize = req.path === '/profile-image' ? '5MB' : '50MB';
    return res.status(400).json(errorResponse(`File too large. Maximum size is ${maxSize}.`));
  }
  res.status(err.message?.startsWith('File type and extension') || err.message?.startsWith('Profile images must') ? 415 : 400)
    .json(errorResponse(err.message || 'Upload failed'));
});

export default router;
