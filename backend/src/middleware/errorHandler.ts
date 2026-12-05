import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/errors.js';
import { errorResponse } from '../utils/response.js';
import { logger } from '../config/logger.js';

export function errorHandler(
  err: Error | AppError,
  req: Request,
  res: Response,
  next: NextFunction
) {
  if (err instanceof AppError) {
    logger.error('Application error', {
      statusCode: err.statusCode,
      message: err.message,
      isOperational: err.isOperational,
      path: req.path,
      method: req.method,
    });
    
    return res.status(err.statusCode).json(
      errorResponse(err.message)
    );
  }
  
  // Unexpected errors
  logger.error('Unexpected error', {
    error: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
  });
  
  return res.status(500).json(
    errorResponse('Internal server error')
  );
}
