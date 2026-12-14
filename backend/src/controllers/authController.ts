import { Request, Response, NextFunction } from 'express';
import { authService } from '../services/authService.js';
import { googleAuth } from '../services/googleAuthService.js';
import { GoogleAccountNotFoundError } from '../utils/errors.js';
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
      const { idToken, role, intent } = req.body;
      if (!idToken) {
        return res.status(400).json({ success: false, error: 'idToken is required' });
      }
      // Default to 'login' (never auto-create). Only an explicit 'register'
      // intent from the create-account page may create a new account, and
      // only with an explicitly selected student/teacher role.
      const googleIntent = typeof intent === 'string' && intent.toLowerCase() === 'register' ? 'register' : 'login';
      const result = await googleAuth(
        idToken,
        typeof role === 'string' ? role : undefined,
        googleIntent,
      );
      res.json(successResponse(result, 'Google login successful'));
    } catch (error) {
      if (error instanceof GoogleAccountNotFoundError) {
        return res.status(error.statusCode).json({
          success: false,
          error: error.message,
          code: error.code,
          timestamp: new Date().toISOString(),
        });
      }
      next(error);
    }
  }
}

export const authController = new AuthController();
