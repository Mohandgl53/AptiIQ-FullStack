import { Request, Response } from 'express';
import { passwordResetService } from '../services/passwordResetService.js';
import { successResponse, errorResponse } from '../utils/response.js';

export class PasswordResetController {
  async requestReset(req: Request, res: Response) {
    try {
      const { email } = req.body;
      if (!email) return res.status(400).json(errorResponse('Email is required'));
      const result = await passwordResetService.requestReset(email);
      res.json(successResponse(result));
    } catch (err: any) {
      res.status(err.statusCode || 400).json(errorResponse(err.message || 'Failed to process request'));
    }
  }

  async validateToken(req: Request, res: Response) {
    try {
      const { token } = req.query as { token: string };
      if (!token) return res.status(400).json(errorResponse('Token is required'));
      const result = await passwordResetService.validateToken(token);
      res.json(successResponse(result));
    } catch (err: any) {
      res.status(err.statusCode || 400).json(errorResponse(err.message || 'Invalid token'));
    }
  }

  async resetPassword(req: Request, res: Response) {
    try {
      const { token, newPassword } = req.body;
      if (!token || !newPassword) return res.status(400).json(errorResponse('Token and new password are required'));
      const result = await passwordResetService.resetPassword(token, newPassword);
      res.json(successResponse(result));
    } catch (err: any) {
      res.status(err.statusCode || 400).json(errorResponse(err.message || 'Failed to reset password'));
    }
  }
}

export const passwordResetController = new PasswordResetController();
