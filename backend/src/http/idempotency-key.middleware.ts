import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { AppError } from '../shared/app-error.js';

declare global {
  namespace Express {
    interface Request {
      idempotencyKey?: string;
    }
  }
}

const idempotencyKeySchema = z.string().uuid();

export function requireIdempotencyKey(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers['idempotency-key'];
  const result = idempotencyKeySchema.safeParse(header);

  if (!result.success) {
    next(
      AppError.validationError('Дані запиту не пройшли перевірку.', [
        { path: 'Idempotency-Key', message: 'Заголовок Idempotency-Key має бути UUID.' },
      ]),
    );
    return;
  }

  req.idempotencyKey = result.data;
  next();
}
