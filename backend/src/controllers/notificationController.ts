import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth.js';
import { notificationService } from '../services/notificationService.js';
import { successResponse } from '../utils/response.js';

export class NotificationController {
  async getNotifications(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      const notifications = await notificationService.getNotifications(userId);
      res.json(successResponse(notifications));
    } catch (error) { next(error); }
  }

  async markRead(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      const notificationId = String(req.params.notificationId);
      await notificationService.markRead(userId, notificationId);
      res.json(successResponse(null, 'Marked as read'));
    } catch (error) { next(error); }
  }

  async markAllRead(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      await notificationService.markAllRead(userId);
      res.json(successResponse(null, 'All marked as read'));
    } catch (error) { next(error); }
  }

  async deleteNotification(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      const notificationId = String(req.params.notificationId);
      await notificationService.deleteNotification(userId, notificationId);
      res.json(successResponse(null, 'Notification deleted'));
    } catch (error) { next(error); }
  }

  async deleteAll(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      await notificationService.deleteAll(userId);
      res.json(successResponse(null, 'All notifications cleared'));
    } catch (error) { next(error); }
  }
}

export const notificationController = new NotificationController();
