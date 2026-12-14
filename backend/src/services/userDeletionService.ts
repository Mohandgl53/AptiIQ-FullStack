import { v2 as cloudinary } from 'cloudinary';
import { prisma } from '../config/database.js';
import { logger } from '../config/logger.js';
import { NotFoundError } from '../utils/errors.js';

/**
 * Permanently deletes a user and every record belonging to them.
 *
 * Every User relation in the Prisma schema is `onDelete: Cascade`, so this
 * single hard delete also removes: refresh tokens, tests (with their answers,
 * violations, and scope topics), lesson progress, earned badges,
 * notifications, password-reset tokens, and tournament entries — plus, for
 * teachers, their classes (with enrollments, teacher tests, questions,
 * submissions, and materials), and for students, their class enrollments and
 * test submissions. Nothing is soft-deleted or anonymised; the row is gone.
 */
export async function deleteUserCompletely(userId: string): Promise<void> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, profilePicturePublicId: true },
  });
  if (!user) throw new NotFoundError('User');

  // Best-effort: remove the hosted profile image too. A Cloudinary failure
  // must never block the database deletion.
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  if (user.profilePicturePublicId && CLOUDINARY_CLOUD_NAME && CLOUDINARY_API_KEY && CLOUDINARY_API_SECRET) {
    try {
      cloudinary.config({
        cloud_name: CLOUDINARY_CLOUD_NAME,
        api_key: CLOUDINARY_API_KEY,
        api_secret: CLOUDINARY_API_SECRET,
        secure: true,
      });
      await cloudinary.uploader.destroy(user.profilePicturePublicId, { resource_type: 'image', invalidate: true });
    } catch (error) {
      logger.warn('Profile image could not be removed from Cloudinary during account deletion', { userId, error });
    }
  }

  await prisma.$transaction(async (tx) => {
    await tx.user.delete({ where: { id: userId } });
  });

  logger.info('User permanently deleted', { userId, email: user.email });
}
