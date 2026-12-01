import { Router } from 'express';
import { z } from 'zod';
import { UserRole } from '@prisma/client';
import { asyncHandler } from '../../http/async-handler.js';
import { authenticate, requireRole } from '../../http/auth.middleware.js';
import { validate } from '../../http/validate.js';
import { getCohortStudents, postCohort } from './cohorts.controller.js';

const idParamSchema = z.object({ id: z.string().uuid() });

const createCohortSchema = z
  .object({
    startsAt: z.coerce.date(),
    endsAt: z.coerce.date(),
    seatsTotal: z.coerce.number().int().min(1),
  })
  .refine((data) => data.endsAt > data.startsAt, {
    message: 'Дата завершення має бути пізніше за дату початку.',
    path: ['endsAt'],
  });

export const cohortsRouter = Router({ mergeParams: true });

cohortsRouter.post(
  '/',
  authenticate,
  requireRole(UserRole.TEACHER),
  validate(idParamSchema, 'params'),
  validate(createCohortSchema, 'body'),
  asyncHandler(postCohort),
);

export const teacherCohortStudentsRouter = Router({ mergeParams: true });

teacherCohortStudentsRouter.get(
  '/students',
  authenticate,
  requireRole(UserRole.TEACHER),
  validate(idParamSchema, 'params'),
  asyncHandler(getCohortStudents),
);
