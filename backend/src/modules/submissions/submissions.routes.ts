import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { UserRole } from '@prisma/client';
import { asyncHandler } from '../../http/async-handler.js';
import { authenticate, requireRole } from '../../http/auth.middleware.js';
import { validate } from '../../http/validate.js';
import {
  downloadSubmissionFile,
  getCohortSubmissions,
  getMySubmissions,
  postSubmission,
  putGrade,
} from './submissions.controller.js';

const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES },
});

const enrollmentLessonParamsSchema = z.object({
  id: z.string().uuid(),
  lessonId: z.string().uuid(),
});

const idParamSchema = z.object({ id: z.string().uuid() });

const gradeSchema = z.object({
  grade: z.coerce.number().int().min(0).max(100),
  comment: z.string().optional(),
});

export const enrollmentSubmissionsRouter = Router({ mergeParams: true });

enrollmentSubmissionsRouter.post(
  '/lessons/:lessonId/submissions',
  authenticate,
  requireRole(UserRole.STUDENT),
  validate(enrollmentLessonParamsSchema, 'params'),
  upload.single('file'),
  asyncHandler(postSubmission),
);

export const mySubmissionsRouter = Router();

mySubmissionsRouter.get(
  '/',
  authenticate,
  requireRole(UserRole.STUDENT),
  asyncHandler(getMySubmissions),
);

export const submissionsRouter = Router();

submissionsRouter.get(
  '/:id/file',
  authenticate,
  validate(idParamSchema, 'params'),
  asyncHandler(downloadSubmissionFile),
);
submissionsRouter.put(
  '/:id/grade',
  authenticate,
  requireRole(UserRole.TEACHER),
  validate(idParamSchema, 'params'),
  validate(gradeSchema, 'body'),
  asyncHandler(putGrade),
);

export const teacherCohortSubmissionsRouter = Router({ mergeParams: true });

teacherCohortSubmissionsRouter.get(
  '/submissions',
  authenticate,
  requireRole(UserRole.TEACHER),
  validate(idParamSchema, 'params'),
  asyncHandler(getCohortSubmissions),
);
