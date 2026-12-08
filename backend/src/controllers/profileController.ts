import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth.js';
import { profileService } from '../services/profileService.js';
import { successResponse } from '../utils/response.js';

export class ProfileController {
  async getProfile(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      const profile = await profileService.getProfile(userId);
      res.json(successResponse(profile));
    } catch (error) {
      next(error);
    }
  }

  async updateProfile(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      const { name, college, linkedinUrl, timezone, profilePictureUrl } = req.body;
      const profile = await profileService.updateProfile(userId, { name, college, linkedinUrl, timezone, profilePictureUrl });
      res.json(successResponse(profile, 'Profile updated successfully'));
    } catch (error) {
      next(error);
    }
  }

  async changePassword(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      const { currentPassword, newPassword } = req.body;
      await profileService.changePassword(userId, currentPassword, newPassword);
      res.json(successResponse(null, 'Password changed successfully'));
    } catch (error) {
      next(error);
    }
  }

  async getStats(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      const stats = await profileService.getStats(userId);
      res.json(successResponse(stats));
    } catch (error) {
      next(error);
    }
  }

  async getTestHistory(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      const limit = parseInt(req.query.limit as string) || 10;
      const history = await profileService.getTestHistory(userId, limit);
      res.json(successResponse(history));
    } catch (error) {
      next(error);
    }
  }
}

export const profileController = new ProfileController();
