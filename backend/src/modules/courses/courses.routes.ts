import { Router } from 'express';
import { z } from 'zod';
import { CourseLanguage, CourseLevel } from '@prisma/client';
import { asyncHandler } from '../../http/async-handler.js';
import { validate } from '../../http/validate.js';
import { getCourse, getCourses, getLesson } from './courses.controller.js';

const listCoursesQuerySchema = z.object({
  topicId: z.string().uuid().optional(),
  level: z.enum(CourseLevel).optional(),
  language: z.enum(CourseLanguage).optional(),
  q: z.string().min(1).optional(),
  page: z.coerce.number().int().min(1).optional(),
  pageSize: z.coerce.number().int().min(1).max(50).optional(),
});

const idParamSchema = z.object({ id: z.string().uuid() });

export const coursesRouter = Router();

coursesRouter.get('/', validate(listCoursesQuerySchema, 'query'), asyncHandler(getCourses));
coursesRouter.get('/:id', validate(idParamSchema, 'params'), asyncHandler(getCourse));

export const lessonsRouter = Router();

lessonsRouter.get('/:id', validate(idParamSchema, 'params'), asyncHandler(getLesson));
