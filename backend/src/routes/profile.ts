import { Router } from 'express';
import { profileController } from '../controllers/profileController.js';
import { authenticate } from '../middleware/auth.js';
import { validateBody } from '../middleware/validation.js';
import { z } from 'zod';

const router = Router();

router.use(authenticate);

const updateProfileSchema = z.object({
  name: z.string().min(2).optional(),
  college: z.string().optional().nullable(),
  linkedinUrl: z.string().url().optional().nullable().or(z.literal('')),
  timezone: z.string().optional(),
  profilePictureUrl: z.string().url().nullable().optional(),
  notificationPreferences: z.object({
    testActivity: z.boolean().optional(),
    classUpdates: z.boolean().optional(),
    achievements: z.boolean().optional(),
    general: z.boolean().optional(),
  }).optional(),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required').optional(),
  newPassword: z.string().min(8, 'New password must be at least 8 characters'),
});

const deleteAccountSchema = z.object({
  confirmation: z.literal('DELETE'),
  password: z.string().optional(),
});

router.get('/', profileController.getProfile.bind(profileController));
router.put('/', validateBody(updateProfileSchema), profileController.updateProfile.bind(profileController));
router.put('/password', validateBody(changePasswordSchema), profileController.changePassword.bind(profileController));
router.delete('/account', validateBody(deleteAccountSchema), profileController.deleteAccount.bind(profileController));
router.get('/export', profileController.getAccountExport.bind(profileController));
router.get('/stats', profileController.getStats.bind(profileController));
router.get('/test-history', profileController.getTestHistory.bind(profileController));
router.get('/lesson-history', profileController.getLessonHistory.bind(profileController));
router.get('/activity', profileController.getActivity.bind(profileController));

export default router;
