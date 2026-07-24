import { Request, Response, NextFunction } from 'express';
import { ApiErrorResponse } from '../types.js';

export function errorHandler(err: Error, _req: Request, res: Response, _next: NextFunction): void {
  const isDev = process.env.NODE_ENV !== 'production';
  const statusCode = res.statusCode && res.statusCode !== 200 ? res.statusCode : 500;

  console.error(`[ErrorHandler] ${err.name}: ${err.message}`);
  if (isDev && err.stack) console.error(err.stack);

  const body: ApiErrorResponse = { error: err.message || 'An unexpected error occurred' };
  res.status(statusCode).json(body);
}
