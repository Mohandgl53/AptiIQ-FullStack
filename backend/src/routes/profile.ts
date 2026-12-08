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
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters'),
});

router.get('/', profileController.getProfile.bind(profileController));
router.put('/', validateBody(updateProfileSchema), profileController.updateProfile.bind(profileController));
router.put('/password', validateBody(changePasswordSchema), profileController.changePassword.bind(profileController));
router.get('/stats', profileController.getStats.bind(profileController));
router.get('/test-history', profileController.getTestHistory.bind(profileController));

export default router;
