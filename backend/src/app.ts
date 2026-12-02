import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import { env } from './config/env.js';
import { errorHandler } from './http/error-handler.js';
import { requestId } from './http/request-id.js';
import { adminRouter } from './modules/admin/admin.routes.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { catalogRouter } from './modules/catalog/catalog.routes.js';
import { cohortsRouter, teacherCohortStudentsRouter } from './modules/cohorts/cohorts.routes.js';
import {
  coursesRouter,
  lessonsRouter,
  teacherCoursesRouter,
} from './modules/courses/courses.routes.js';
import {
  cohortEnrollmentsRouter,
  myEnrollmentsRouter,
} from './modules/enrollments/enrollments.routes.js';
import { enrollmentProgressRouter } from './modules/progress/progress.routes.js';
import {
  enrollmentSubmissionsRouter,
  mySubmissionsRouter,
  submissionsRouter,
  teacherCohortSubmissionsRouter,
} from './modules/submissions/submissions.routes.js';
import { logger } from './shared/logger.js';
import { prisma } from './shared/prisma.js';

export function createApp(): Express {
  const app = express();

  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(cors({ origin: env.corsOrigins, credentials: true }));
  app.use(express.json({ limit: '100kb' }));
  app.use(requestId);
  app.use(
    pinoHttp({
      logger,
      genReqId: (req) => req.id,
    }),
  );

  app.get('/api/health', (_req, res, next) => {
    prisma.$queryRaw`SELECT 1`
      .then(() => {
        res.json({ status: 'ok', db: 'up' });
      })
      .catch((error: unknown) => {
        next(error);
      });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/topics', catalogRouter);
  app.use('/api/teacher/courses', teacherCoursesRouter);
  app.use('/api/courses/:id/cohorts', cohortsRouter);
  app.use('/api/courses', coursesRouter);
  app.use('/api/lessons', lessonsRouter);
  app.use('/api/cohorts/:id/enrollments', cohortEnrollmentsRouter);
  app.use('/api/me/enrollments', myEnrollmentsRouter);
  app.use('/api/enrollments/:id', enrollmentProgressRouter);
  app.use('/api/enrollments/:id', enrollmentSubmissionsRouter);
  app.use('/api/me/submissions', mySubmissionsRouter);
  app.use('/api/submissions', submissionsRouter);
  app.use('/api/teacher/cohorts/:id', teacherCohortStudentsRouter);
  app.use('/api/teacher/cohorts/:id', teacherCohortSubmissionsRouter);
  app.use('/api/admin', adminRouter);

  app.use(errorHandler);

  return app;
}
