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
      const { name, college, linkedinUrl, timezone, profilePictureUrl, notificationPreferences } = req.body;
      const profile = await profileService.updateProfile(userId, { name, college, linkedinUrl, timezone, profilePictureUrl, notificationPreferences });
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

  async deleteAccount(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      const { password, confirmation } = req.body;
      await profileService.deleteAccount(userId, password, confirmation);
      res.json(successResponse(null, 'Account deleted permanently'));
    } catch (error) {
      next(error);
    }
  }

  async getAccountExport(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const data = await profileService.getAccountExport(req.user!.userId);
      res.setHeader('Content-Disposition', 'attachment; filename="aptiq-my-data.json"');
      res.json(data);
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

  async getLessonHistory(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const limit = Math.min(Math.max(parseInt(req.query.limit as string) || 20, 1), 50);
      const history = await profileService.getLessonHistory(req.user!.userId, limit);
      res.json(successResponse(history));
    } catch (error) {
      next(error);
    }
  }

  async getActivity(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const year = req.query.year === undefined ? new Date().getUTCFullYear() : Number(req.query.year);
      const activity = await profileService.getActivity(req.user!.userId, year);
      res.json(successResponse(activity));
    } catch (error) {
      next(error);
    }
  }
}

export const profileController = new ProfileController();
