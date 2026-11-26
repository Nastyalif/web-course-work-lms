import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../shared/app-error.js';
import { logger } from '../shared/logger.js';
import { toProblemDocument } from './problem.js';

export function errorHandler(
  error: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  const document = toProblemDocument(error, req.originalUrl, String(req.id));

  if (!(error instanceof AppError)) {
    logger.error({ err: error, requestId: req.id }, 'unhandled error');
  }

  res.status(document.status).type('application/problem+json').json(document);
}
