import { Router } from 'express';
import { z } from 'zod';
import { CourseLanguage, CourseLevel, CourseStatus, UserRole } from '@prisma/client';
import { asyncHandler } from '../../http/async-handler.js';
import { authenticate, requireRole } from '../../http/auth.middleware.js';
import { validate } from '../../http/validate.js';
import {
  getAllCourses,
  getCohortReportHandler,
  getTeachers,
  putPublication,
  putTeacher,
} from './admin.controller.js';

const idParamSchema = z.object({ id: z.string().uuid() });

const publicationSchema = z.object({ status: z.enum(CourseStatus) });

const assignTeacherSchema = z.object({ teacherId: z.string().uuid() });

const listAllCoursesQuerySchema = z.object({
  topicId: z.string().uuid().optional(),
  level: z.enum(CourseLevel).optional(),
  language: z.enum(CourseLanguage).optional(),
  q: z.string().min(1).optional(),
  page: z.coerce.number().int().min(1).optional(),
  pageSize: z.coerce.number().int().min(1).max(50).optional(),
});

export const adminRouter = Router();

adminRouter.use(authenticate, requireRole(UserRole.ADMIN));

adminRouter.get(
  '/courses',
  validate(listAllCoursesQuerySchema, 'query'),
  asyncHandler(getAllCourses),
);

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
