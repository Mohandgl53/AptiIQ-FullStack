import { Router, Request, Response } from 'express';
import { unlink } from 'node:fs/promises';
import { authenticate } from '../middleware/auth.js';
import { upload, validateUploadedFile } from '../config/upload.js';
import { successResponse, errorResponse } from '../utils/response.js';
import { logger } from '../config/logger.js';

const router = Router();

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
router.use((err: any, _req: Request, res: Response, _next: any) => {
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json(errorResponse('File too large. Maximum size is 50MB.'));
  }
  res.status(err.message?.startsWith('File type and extension') ? 415 : 400)
    .json(errorResponse(err.message || 'Upload failed'));
});

export default router;
