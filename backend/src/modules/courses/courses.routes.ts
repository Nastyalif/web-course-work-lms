import { Router } from 'express';
import { z } from 'zod';
import { CourseLanguage, CourseLevel, MaterialKind, UserRole } from '@prisma/client';
import { asyncHandler } from '../../http/async-handler.js';
import { authenticate, optionalAuthenticate, requireRole } from '../../http/auth.middleware.js';
import { validate } from '../../http/validate.js';
import {
  getCourse,
  getCourses,
  getLesson,
  getTeacherCourses,
  patchCourse,
  patchLesson,
  postCourse,
  postLesson,
  postMaterial,
} from './courses.controller.js';

const listCoursesQuerySchema = z.object({
  topicId: z.string().uuid().optional(),
  level: z.enum(CourseLevel).optional(),
  language: z.enum(CourseLanguage).optional(),
  q: z.string().min(1).optional(),
  page: z.coerce.number().int().min(1).optional(),
  pageSize: z.coerce.number().int().min(1).max(50).optional(),
});

const idParamSchema = z.object({ id: z.string().uuid() });

const createCourseSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  level: z.enum(CourseLevel),
  language: z.enum(CourseLanguage),
  topicIds: z.array(z.string().uuid()).optional(),
});

const updateCourseSchema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().min(1).optional(),
  level: z.enum(CourseLevel).optional(),
  language: z.enum(CourseLanguage).optional(),
  sequentialAccess: z.boolean().optional(),
  topicIds: z.array(z.string().uuid()).optional(),
});

const createLessonSchema = z.object({
  title: z.string().min(1),
  content: z.string().min(1),
  isFree: z.boolean(),
  position: z.coerce.number().int().min(1).optional(),
});

const updateLessonSchema = z.object({
  title: z.string().min(1).optional(),
  content: z.string().min(1).optional(),
  isFree: z.boolean().optional(),
  position: z.coerce.number().int().min(1).optional(),
});

const createMaterialSchema = z.object({
  title: z.string().min(1),
  kind: z.enum(MaterialKind),
  value: z.string().min(1),
});

export const coursesRouter = Router();

coursesRouter.get('/', validate(listCoursesQuerySchema, 'query'), asyncHandler(getCourses));
coursesRouter.post(
  '/',
  authenticate,
  requireRole(UserRole.TEACHER),
  validate(createCourseSchema, 'body'),
  asyncHandler(postCourse),
);
coursesRouter.get('/:id', validate(idParamSchema, 'params'), asyncHandler(getCourse));
coursesRouter.patch(
  '/:id',
  authenticate,
  requireRole(UserRole.TEACHER),
  validate(idParamSchema, 'params'),
  validate(updateCourseSchema, 'body'),
  asyncHandler(patchCourse),
);
coursesRouter.post(
  '/:id/lessons',
  authenticate,
  requireRole(UserRole.TEACHER),
  validate(idParamSchema, 'params'),
  validate(createLessonSchema, 'body'),
  asyncHandler(postLesson),
);

export const lessonsRouter = Router();

lessonsRouter.get(
  '/:id',
  optionalAuthenticate,
  validate(idParamSchema, 'params'),
  asyncHandler(getLesson),
);
lessonsRouter.patch(
  '/:id',
  authenticate,
  requireRole(UserRole.TEACHER),
  validate(idParamSchema, 'params'),
  validate(updateLessonSchema, 'body'),
  asyncHandler(patchLesson),
);
lessonsRouter.post(
  '/:id/materials',
  authenticate,
  requireRole(UserRole.TEACHER),
  validate(idParamSchema, 'params'),
  validate(createMaterialSchema, 'body'),
  asyncHandler(postMaterial),
);

export const teacherCoursesRouter = Router();

teacherCoursesRouter.get(
  '/',
  authenticate,
  requireRole(UserRole.TEACHER),
  asyncHandler(getTeacherCourses),
);
