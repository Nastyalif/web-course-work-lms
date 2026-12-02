import type { Request, Response } from 'express';
import {
  assignCourseTeacher,
  getCohortReport,
  listTeachers,
  setCoursePublication,
} from './admin.service.js';

export async function putPublication(req: Request, res: Response): Promise<void> {
  const course = await setCoursePublication(req.params.id as string, req.body.status);
  res.json(course);
}

export async function putTeacher(req: Request, res: Response): Promise<void> {
  const course = await assignCourseTeacher(req.params.id as string, req.body.teacherId);
  res.json(course);
}

export async function getTeachers(_req: Request, res: Response): Promise<void> {
  const teachers = await listTeachers();
  res.json(teachers);
}

export async function getCohortReportHandler(req: Request, res: Response): Promise<void> {
  const report = await getCohortReport(req.params.id as string);
  res.json(report);
}
