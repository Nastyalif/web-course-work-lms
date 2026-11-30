import type { Request, Response } from 'express';
import { requireUser } from '../../http/auth.middleware.js';
import { createCohort } from './cohorts.service.js';

export async function postCohort(req: Request, res: Response): Promise<void> {
  const teacherId = requireUser(req).id;
  const cohort = await createCohort(teacherId, req.params.id as string, req.body);
  res.status(201).json(cohort);
}
