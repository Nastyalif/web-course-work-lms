import type { Request, Response } from 'express';
import { requireUser } from '../../http/auth.middleware.js';
import { AppError } from '../../shared/app-error.js';
import { createEnrollment, listMyEnrollments } from './enrollments.service.js';

export async function postEnrollment(req: Request, res: Response): Promise<void> {
  const userId = requireUser(req).id;
  if (!req.idempotencyKey) {
    throw AppError.validationError('Дані запиту не пройшли перевірку.', [
      { path: 'Idempotency-Key', message: 'Заголовок Idempotency-Key є обов’язковим.' },
    ]);
  }

  const result = await createEnrollment({
    userId,
    cohortId: req.params.id as string,
    idempotencyKey: req.idempotencyKey,
  });

  res.status(result.status).json(result.body);
}

export async function getMyEnrollments(req: Request, res: Response): Promise<void> {
  const userId = requireUser(req).id;
  const enrollments = await listMyEnrollments(userId);
  res.json(enrollments);
}
