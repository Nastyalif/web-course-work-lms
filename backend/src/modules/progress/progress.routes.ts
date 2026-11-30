import { Router } from 'express';
import { z } from 'zod';
import { UserRole } from '@prisma/client';
import { asyncHandler } from '../../http/async-handler.js';
import { authenticate, requireRole } from '../../http/auth.middleware.js';
import { validate } from '../../http/validate.js';
import { deleteCompletion, getProgress, putCompletion } from './progress.controller.js';

const paramsSchema = z.object({ id: z.string().uuid(), lessonId: z.string().uuid().optional() });

export const enrollmentProgressRouter = Router({ mergeParams: true });

enrollmentProgressRouter.use(authenticate, requireRole(UserRole.STUDENT));

enrollmentProgressRouter.get(
  '/progress',
  validate(paramsSchema, 'params'),
  asyncHandler(getProgress),
);

enrollmentProgressRouter.put(
  '/lessons/:lessonId/completion',
  validate(paramsSchema, 'params'),
  asyncHandler(putCompletion),
);

enrollmentProgressRouter.delete(
  '/lessons/:lessonId/completion',
  validate(paramsSchema, 'params'),
  asyncHandler(deleteCompletion),
);
