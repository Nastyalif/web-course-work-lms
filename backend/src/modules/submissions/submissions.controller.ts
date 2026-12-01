import type { Request, Response } from 'express';
import { requireUser } from '../../http/auth.middleware.js';
import { AppError } from '../../shared/app-error.js';
import {
  createSubmission,
  getSubmissionFile,
  gradeSubmission,
  listCohortSubmissions,
  listMySubmissions,
} from './submissions.service.js';

export async function postSubmission(req: Request, res: Response): Promise<void> {
  const userId = requireUser(req).id;
  if (!req.file) {
    throw AppError.validationError('Дані запиту не пройшли перевірку.', [
      { path: 'file', message: 'Файл домашньої роботи є обов’язковим.' },
    ]);
  }

  const submission = await createSubmission(
    userId,
    req.params.id as string,
    req.params.lessonId as string,
    {
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      buffer: req.file.buffer as Buffer<ArrayBuffer>,
    },
  );

  res.status(201).json(submission);
}

export async function getMySubmissions(req: Request, res: Response): Promise<void> {
  const userId = requireUser(req).id;
  const submissions = await listMySubmissions(userId);
  res.json(submissions);
}

export async function downloadSubmissionFile(req: Request, res: Response): Promise<void> {
  const user = requireUser(req);
  const file = await getSubmissionFile(user.id, user.role, req.params.id as string);
  res.setHeader('Content-Disposition', `attachment; filename="${file.fileName}"`);
  res.type(file.mimeType).send(file.content);
}

export async function getCohortSubmissions(req: Request, res: Response): Promise<void> {
  const teacherId = requireUser(req).id;
  const submissions = await listCohortSubmissions(teacherId, req.params.id as string);
  res.json(submissions);
}

export async function putGrade(req: Request, res: Response): Promise<void> {
  const teacherId = requireUser(req).id;
  const submission = await gradeSubmission(teacherId, req.params.id as string, req.body);
  res.json(submission);
}
