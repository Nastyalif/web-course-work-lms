import type { Request, Response } from 'express';
import { requireUser } from '../../http/auth.middleware.js';
import {
  getProgressForOwner,
  markLessonComplete,
  unmarkLessonComplete,
} from './progress.service.js';

export async function putCompletion(req: Request, res: Response): Promise<void> {
  const userId = requireUser(req).id;
  const result = await markLessonComplete(
    userId,
    req.params.id as string,
    req.params.lessonId as string,
  );
  res.json(result);
}

export async function deleteCompletion(req: Request, res: Response): Promise<void> {
  const userId = requireUser(req).id;
  const result = await unmarkLessonComplete(
    userId,
    req.params.id as string,
    req.params.lessonId as string,
  );
  res.json(result);
}

export async function getProgress(req: Request, res: Response): Promise<void> {
  const userId = requireUser(req).id;
  const result = await getProgressForOwner(userId, req.params.id as string);
  res.json(result);
}
