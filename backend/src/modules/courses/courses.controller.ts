import type { Request, Response } from 'express';
import { requireUser } from '../../http/auth.middleware.js';
import { getLessonForUser } from '../progress/progress.service.js';
import {
  addMaterial,
  createCourse,
  createLesson,
  getCourseById,
  listCourses,
  listTeacherCourses,
  updateCourse,
  updateLesson,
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
  const lesson = await getLessonForUser(req.params.id as string, req.user);
  res.json(lesson);
}

export async function postCourse(req: Request, res: Response): Promise<void> {
  const teacherId = requireUser(req).id;
  const course = await createCourse({ teacherId, ...req.body });
  res.status(201).json(course);
}

export async function patchCourse(req: Request, res: Response): Promise<void> {
  const teacherId = requireUser(req).id;
  const course = await updateCourse(teacherId, req.params.id as string, req.body);
  res.json(course);
}

export async function getTeacherCourses(req: Request, res: Response): Promise<void> {
  const teacherId = requireUser(req).id;
  const courses = await listTeacherCourses(teacherId);
  res.json(courses);
}

export async function postLesson(req: Request, res: Response): Promise<void> {
  const teacherId = requireUser(req).id;
  const lesson = await createLesson(teacherId, req.params.id as string, req.body);
  res.status(201).json(lesson);
}

export async function patchLesson(req: Request, res: Response): Promise<void> {
  const teacherId = requireUser(req).id;
  const lesson = await updateLesson(teacherId, req.params.id as string, req.body);
  res.json(lesson);
}

export async function postMaterial(req: Request, res: Response): Promise<void> {
  const teacherId = requireUser(req).id;
  const material = await addMaterial(teacherId, req.params.id as string, req.body);
  res.status(201).json(material);
}
