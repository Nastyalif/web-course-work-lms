import type { Request, Response } from 'express';
import {
  getCourseById,
  getFreeLessonById,
  listCourses,
  type ListCoursesFilters,
} from './courses.service.js';

export async function getCourses(req: Request, res: Response): Promise<void> {
  const page = await listCourses(req.query as unknown as ListCoursesFilters);
  res.json(page);
}

export async function getCourse(req: Request, res: Response): Promise<void> {
  const course = await getCourseById(req.params.id as string);
  res.json(course);
}

export async function getLesson(req: Request, res: Response): Promise<void> {
  const lesson = await getFreeLessonById(req.params.id as string);
  res.json(lesson);
}
