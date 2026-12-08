import { Request, Response, NextFunction } from 'express';
import { ZodError, ZodType } from 'zod';
import { errorResponse } from '../utils/response.js';

function formatValidationErrors(error: unknown): string {
  if (!(error instanceof ZodError)) return '[]';
  return JSON.stringify(
    error.issues.map((issue) => ({
      field: issue.path.map(String).join('.'),
      message: issue.message,
    }))
  );
}

export function validateBody<T extends ZodType>(schema: T) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      schema.parse(req.body);
      next();
    } catch (error) {
      return res.status(400).json(
        errorResponse('Validation failed', formatValidationErrors(error))
      );
    }
  };
}

export function validateQuery<T extends ZodType>(schema: T) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      schema.parse(req.query);
      next();
    } catch (error) {
      return res.status(400).json(
        errorResponse('Validation failed', formatValidationErrors(error))
      );
    }
  };
}
