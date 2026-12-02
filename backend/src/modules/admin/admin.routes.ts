import { Router } from 'express';
import { z } from 'zod';
import { CourseStatus, UserRole } from '@prisma/client';
import { asyncHandler } from '../../http/async-handler.js';
import { authenticate, requireRole } from '../../http/auth.middleware.js';
import { validate } from '../../http/validate.js';
import {
  getCohortReportHandler,
  getTeachers,
  putPublication,
  putTeacher,
} from './admin.controller.js';

const idParamSchema = z.object({ id: z.string().uuid() });

const publicationSchema = z.object({ status: z.enum(CourseStatus) });

const assignTeacherSchema = z.object({ teacherId: z.string().uuid() });

export const adminRouter = Router();

adminRouter.use(authenticate, requireRole(UserRole.ADMIN));

adminRouter.put(
  '/courses/:id/publication',
  validate(idParamSchema, 'params'),
  validate(publicationSchema, 'body'),
  asyncHandler(putPublication),
);

adminRouter.put(
  '/courses/:id/teacher',
  validate(idParamSchema, 'params'),
  validate(assignTeacherSchema, 'body'),
  asyncHandler(putTeacher),
);

adminRouter.get('/teachers', asyncHandler(getTeachers));

adminRouter.get(
  '/cohorts/:id/report',
  validate(idParamSchema, 'params'),
  asyncHandler(getCohortReportHandler),
);
