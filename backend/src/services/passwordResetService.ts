import { prisma } from '../config/database.js';
import { hashPassword, validatePasswordStrength } from '../utils/bcrypt.js';
import { ValidationError, NotFoundError } from '../utils/errors.js';
import { logger } from '../config/logger.js';
import { isEmailConfigured, sendPasswordResetEmail } from '../config/mailer.js';
import crypto from 'crypto';

export class PasswordResetService {
  async requestReset(email: string) {
    const user = await prisma.user.findUnique({ where: { email } });
    // Always return success to prevent email enumeration
    if (!user) {
      logger.info('Password reset requested for non-existent email', { email });
      return { message: 'If that email exists, a reset link has been sent.' };
    }

    // Invalidate old tokens
    await prisma.passwordResetToken.updateMany({
      where: { userId: user.id, used: false },
      data: { used: true },
    });

    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await prisma.passwordResetToken.create({
      data: { userId: user.id, token, expiresAt },
    });

    const frontendUrl = process.env.FRONTEND_URL ?? 'http://localhost:5173';
    const resetTarget = new URL('/reset-password', frontendUrl);
    resetTarget.searchParams.set('token', token);
    const resetUrl = resetTarget.toString();

    if (isEmailConfigured()) {
      await sendPasswordResetEmail(email, resetUrl);
    } else if (process.env.NODE_ENV === 'production') {
      // Never print a live reset token in production logs. Keep the public
      // response generic, but make the misconfiguration visible to operators.
      logger.error('Password reset email delivery is not configured', { email });
    } else {
      logger.info('Password reset link (development only)', { email, resetUrl });
      console.log('\n🔑 PASSWORD RESET LINK (dev mode):');
      console.log(`   Email: ${email}`);
      console.log(`   URL: ${resetUrl}\n`);
    }

    return { message: 'If that email exists, a reset link has been sent.' };
  }

  async validateToken(token: string) {
    const record = await prisma.passwordResetToken.findUnique({
      where: { token },
      include: { user: { select: { email: true } } },
    });

    if (!record || record.used || record.expiresAt < new Date()) {
      throw new ValidationError('Invalid or expired reset token');
    }

    return { valid: true, email: record.user.email };
  }

  async resetPassword(token: string, newPassword: string) {
    const record = await prisma.passwordResetToken.findUnique({
      where: { token },
      include: { user: true },
    });

    if (!record || record.used || record.expiresAt < new Date()) {
      throw new ValidationError('Invalid or expired reset token');
    }

    const validation = validatePasswordStrength(newPassword);
    if (!validation.valid) {
      throw new ValidationError(validation.errors.join(', '));
    }

    const passwordHash = await hashPassword(newPassword);

    await prisma.$transaction([
      prisma.user.update({
        where: { id: record.userId },
        data: { passwordHash, failedLoginAttempts: 0, lockedUntil: null },
      }),
      prisma.passwordResetToken.update({
        where: { id: record.id },
        data: { used: true },
      }),
      // Revoke all refresh tokens for security
      prisma.refreshToken.updateMany({
        where: { userId: record.userId },
        data: { revoked: true },
      }),
    ]);

    logger.info('Password reset successful', { userId: record.userId });
    return { message: 'Password reset successfully. Please log in with your new password.' };
  }
}

export const passwordResetService = new PasswordResetService();
