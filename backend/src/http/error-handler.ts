import type { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { AppError } from '../shared/app-error.js';
import { logger } from '../shared/logger.js';
import { toProblemDocument } from './problem.js';

function normalizeError(error: unknown): unknown {
  if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
    return AppError.payloadTooLarge('Розмір файлу перевищує 2 МБ.');
  }
  return error;
}

export function errorHandler(
  rawError: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  const error = normalizeError(rawError);
  const document = toProblemDocument(error, req.originalUrl, String(req.id));

  if (!(error instanceof AppError)) {
    logger.error({ err: error, requestId: req.id }, 'unhandled error');
  }

  res.status(document.status).type('application/problem+json').json(document);
}
