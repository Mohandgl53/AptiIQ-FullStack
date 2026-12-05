import { Request, Response, NextFunction } from 'express';
import { authService } from '../services/authService.js';
import { googleAuth } from '../services/googleAuthService.js';
import { successResponse } from '../utils/response.js';

export class AuthController {
  async register(req: Request, res: Response, next: NextFunction) {
    try {
      const { email, password, name, college, role } = req.body;
      const result = await authService.register(email, password, name, college, role);
      
      res.status(201).json(successResponse(result, 'Registration successful'));
    } catch (error) {
      next(error);
    }
  }

  async login(req: Request, res: Response, next: NextFunction) {
    try {
      const { email, password } = req.body;
      const result = await authService.login(email, password);
      
      res.json(successResponse(result, 'Login successful'));
    } catch (error) {
      next(error);
    }
  }

  async refreshToken(req: Request, res: Response, next: NextFunction) {
    try {
      const { refreshToken } = req.body;
      const result = await authService.refreshAccessToken(refreshToken);
      
      res.json(successResponse(result));
    } catch (error) {
      next(error);
    }
  }

  async logout(req: Request, res: Response, next: NextFunction) {
    try {
      const { refreshToken } = req.body;
      await authService.logout(refreshToken);
      
      res.json(successResponse(null, 'Logout successful'));
    } catch (error) {
      next(error);
    }
  }

  async googleLogin(req: Request, res: Response, next: NextFunction) {
    try {
      const { idToken } = req.body;
      if (!idToken) {
        return res.status(400).json({ success: false, error: 'idToken is required' });
      }
      const result = await googleAuth(idToken);
      res.json(successResponse(result, 'Google login successful'));
    } catch (error) {
      next(error);
    }
  }
}

export const authController = new AuthController();
