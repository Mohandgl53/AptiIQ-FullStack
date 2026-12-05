import { userRepository } from '../repositories/userRepository.js';
import { prisma } from '../config/database.js';
import { hashPassword, comparePassword, validatePasswordStrength } from '../utils/bcrypt.js';
import { generateAccessToken, generateRefreshToken, getRefreshTokenExpiry } from '../utils/jwt.js';
import { AuthenticationError, ValidationError, ConflictError } from '../utils/errors.js';
import { logger } from '../config/logger.js';

export class AuthService {
  async register(email: string, password: string, name: string, college?: string, role?: string) {
    // Validate password strength
    const passwordValidation = validatePasswordStrength(password);
    if (!passwordValidation.valid) {
      throw new ValidationError(passwordValidation.errors.join(', '));
    }

    // Check if user exists
    const existingUser = await userRepository.findByEmail(email);
    if (existingUser) {
      throw new ConflictError('Email already registered');
    }

    // Validate role
    const validRoles = ['STUDENT', 'TEACHER'];
    const userRole = role && validRoles.includes(role.toUpperCase()) 
      ? role.toUpperCase() 
      : 'STUDENT';

    // Hash password
    const passwordHash = await hashPassword(password);

    // Create user
    const user = await userRepository.create({
      email,
      passwordHash,
      name,
      college,
      role: userRole as any,
    });

    logger.info('User registered', { userId: user.id, email });

    // Generate tokens
    const accessToken = generateAccessToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    const refreshToken = generateRefreshToken();
    const refreshTokenExpiry = getRefreshTokenExpiry();

    // Store refresh token
    await prisma.refreshToken.create({
      data: {
        token: refreshToken,
        userId: user.id,
        expiresAt: refreshTokenExpiry,
      },
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        college: user.college,
        profilePictureUrl: user.profilePictureUrl,
        linkedinUrl: user.linkedinUrl,
        timezone: user.timezone,
        currentStreak: user.currentStreak,
        longestStreak: user.longestStreak,
        createdAt: user.createdAt.toISOString(),
        badges: [], // New users have no badges yet
      },
      accessToken,
      refreshToken,
    };
  }

  async login(email: string, password: string) {
    // Find user with badges
    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        userBadges: {
          include: {
            badge: true,
          },
          orderBy: {
            earnedAt: 'desc',
          },
        },
      },
    });

    if (!user) {
      throw new AuthenticationError('Invalid credentials');
    }

    // Check if account is locked
    if (user.lockedUntil && user.lockedUntil > new Date()) {
      const minutesRemaining = Math.ceil(
        (user.lockedUntil.getTime() - Date.now()) / 60000
      );
      throw new AuthenticationError(
        `Account locked. Try again in ${minutesRemaining} minutes.`
      );
    }

    // Verify password
    const isValid = await comparePassword(password, user.passwordHash);
    if (!isValid) {
      // Record failed attempt
      await userRepository.recordFailedLogin(email);

      const newAttempts = user.failedLoginAttempts + 1;
      const maxAttempts = parseInt(process.env.MAX_FAILED_ATTEMPTS || '5');

      if (newAttempts >= maxAttempts) {
        const lockoutDuration = parseInt(process.env.LOCKOUT_DURATION_MINUTES || '30');
        await userRepository.lockAccount(email, lockoutDuration);
        
        logger.warn('Account locked due to failed attempts', { email, attempts: newAttempts });
        
        throw new AuthenticationError(
          `Account locked due to too many failed attempts. Try again in ${lockoutDuration} minutes.`
        );
      }

      throw new AuthenticationError('Invalid credentials');
    }

    // Reset failed attempts on successful login
    await userRepository.resetFailedAttempts(user.id);

    logger.info('User logged in', { userId: user.id, email });

    // Generate tokens
    const accessToken = generateAccessToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    const refreshToken = generateRefreshToken();
    const refreshTokenExpiry = getRefreshTokenExpiry();

    // Store refresh token
    await prisma.refreshToken.create({
      data: {
        token: refreshToken,
        userId: user.id,
        expiresAt: refreshTokenExpiry,
      },
    });

    // Format badges for response
    const badges = user.userBadges.map((ub) => ({
      id: ub.badge.id,
      name: ub.badge.name,
      description: ub.badge.description || '',
      icon: ub.badge.icon || '🏆',
      earnedAt: ub.earnedAt.toISOString(),
    }));

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        college: user.college,
        profilePictureUrl: user.profilePictureUrl,
        linkedinUrl: user.linkedinUrl,
        timezone: user.timezone,
        currentStreak: user.currentStreak,
        longestStreak: user.longestStreak,
        createdAt: user.createdAt.toISOString(),
        badges,
      },
      accessToken,
      refreshToken,
    };
  }

  async refreshAccessToken(refreshToken: string) {
    // Find refresh token
    const tokenRecord = await prisma.refreshToken.findUnique({
      where: { token: refreshToken },
      include: { user: true },
    });

    if (!tokenRecord || tokenRecord.revoked) {
      throw new AuthenticationError('Invalid refresh token');
    }

    if (tokenRecord.expiresAt < new Date()) {
      throw new AuthenticationError('Refresh token expired');
    }

    // Generate new access token
    const accessToken = generateAccessToken({
      userId: tokenRecord.user.id,
      email: tokenRecord.user.email,
      role: tokenRecord.user.role,
    });

    return { accessToken };
  }

  async logout(refreshToken: string) {
    await prisma.refreshToken.updateMany({
      where: { token: refreshToken },
      data: { revoked: true },
    });

    logger.info('User logged out');
  }
}

export const authService = new AuthService();
