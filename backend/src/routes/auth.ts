import { Router } from 'express';
import { authController } from '../controllers/authController.js';
import { passwordResetController } from '../controllers/passwordResetController.js';
import { validateBody } from '../middleware/validation.js';
import { authLimiter } from '../middleware/rateLimiter.js';
import { z } from 'zod';

const router = Router();

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().min(2),
  college: z.string().optional(),
  role: z.enum(['student', 'teacher', 'STUDENT', 'TEACHER']).optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

const refreshSchema = z.object({
  refreshToken: z.string(),
});

router.post('/register', authLimiter, validateBody(registerSchema), authController.register.bind(authController));
router.post('/login', authLimiter, validateBody(loginSchema), authController.login.bind(authController));
router.post('/refresh', validateBody(refreshSchema), authController.refreshToken.bind(authController));
router.post('/logout', validateBody(refreshSchema), authController.logout.bind(authController));

// Google OAuth
router.post('/google', authLimiter, authController.googleLogin.bind(authController));

// Password reset
router.post('/forgot-password', authLimiter, passwordResetController.requestReset.bind(passwordResetController));
router.get('/reset-password/validate', passwordResetController.validateToken.bind(passwordResetController));
router.post('/reset-password', passwordResetController.resetPassword.bind(passwordResetController));

export default router;
