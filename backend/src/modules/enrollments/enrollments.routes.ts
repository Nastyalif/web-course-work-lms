import { Router } from 'express';
import { z } from 'zod';
import { UserRole } from '@prisma/client';
import { asyncHandler } from '../../http/async-handler.js';
import { authenticate, requireRole } from '../../http/auth.middleware.js';
import { requireIdempotencyKey } from '../../http/idempotency-key.middleware.js';
import { validate } from '../../http/validate.js';
import { getMyEnrollments, postEnrollment } from './enrollments.controller.js';

const idParamSchema = z.object({ id: z.string().uuid() });

export const cohortEnrollmentsRouter = Router({ mergeParams: true });

cohortEnrollmentsRouter.post(
  '/',
  authenticate,
  requireRole(UserRole.STUDENT),
  validate(idParamSchema, 'params'),
  requireIdempotencyKey,
  asyncHandler(postEnrollment),
);

export const myEnrollmentsRouter = Router();

myEnrollmentsRouter.get(
  '/',
  authenticate,
  requireRole(UserRole.STUDENT),
  asyncHandler(getMyEnrollments),
);
