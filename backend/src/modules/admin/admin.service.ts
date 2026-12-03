import type { CourseLanguage, CourseLevel, Prisma } from '@prisma/client';
import { CourseStatus, UserRole } from '@prisma/client';
import { AppError } from '../../shared/app-error.js';
import { buildPage, resolvePagination, type Page } from '../../shared/pagination.js';
import { calculateProgressPercent } from '../../shared/progress.js';
import { prisma } from '../../shared/prisma.js';
import {
  courseWithRelations,
  toCourseDetail,
  type CourseDetail,
} from '../courses/courses.service.js';

const courseDetailInclude = {
  ...courseWithRelations,
  lessons: { orderBy: { position: 'asc' as const } },
  cohorts: { orderBy: { startsAt: 'asc' as const } },
};

export interface ListAllCoursesFilters {
  topicId?: string;
  level?: CourseLevel;
  language?: CourseLanguage;
  q?: string;
  page?: number;
  pageSize?: number;
}

export async function listAllCourses(filters: ListAllCoursesFilters): Promise<Page<CourseDetail>> {
  const { page, pageSize, skip, take } = resolvePagination(filters);

  const where: Prisma.CourseWhereInput = {
    ...(filters.level ? { level: filters.level } : {}),
    ...(filters.language ? { language: filters.language } : {}),
    ...(filters.topicId ? { topics: { some: { topicId: filters.topicId } } } : {}),
    ...(filters.q ? { title: { contains: filters.q, mode: 'insensitive' } } : {}),
  };

  const [courses, total] = await Promise.all([
    prisma.course.findMany({
      where,
      include: courseDetailInclude,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip,
      take,
    }),
    prisma.course.count({ where }),
  ]);

  return buildPage(courses.map(toCourseDetail), total, page, pageSize);
}

export async function setCoursePublication(
  courseId: string,
  status: CourseStatus,
): Promise<CourseDetail> {
  const existing = await prisma.course.findUnique({ where: { id: courseId } });
  if (!existing) {
    throw AppError.notFound('Курс не знайдено.');
  }

  const course = await prisma.course.update({
    where: { id: courseId },
    data: { status },
    include: courseDetailInclude,
  });

  return toCourseDetail(course);
}

export async function assignCourseTeacher(
  courseId: string,
  teacherId: string,
): Promise<CourseDetail> {
  const existing = await prisma.course.findUnique({ where: { id: courseId } });
  if (!existing) {
    throw AppError.notFound('Курс не знайдено.');
  }

  const teacher = await prisma.user.findFirst({ where: { id: teacherId, role: UserRole.TEACHER } });
  if (!teacher) {
    throw AppError.notFound('Викладача не знайдено.');
  }

  const course = await prisma.course.update({
    where: { id: courseId },
    data: { teacherId },
    include: courseDetailInclude,
  });

  return toCourseDetail(course);
}

export interface TeacherSummary {
  id: string;
  fullName: string;
  email: string;
}

export async function listTeachers(): Promise<TeacherSummary[]> {
  const teachers = await prisma.user.findMany({
    where: { role: UserRole.TEACHER },
    orderBy: { fullName: 'asc' },
  });

  return teachers.map((teacher) => ({
    id: teacher.id,
    fullName: teacher.fullName,
    email: teacher.email,
  }));
}

export interface CohortReportStudent {
  userId: string;
  fullName: string;
  progressPercent: number;
  averageGrade: number | null;
}

export interface CohortReport {
  cohortId: string;
  students: CohortReportStudent[];
  averagePercent: number;
  averageGrade: number | null;
}

function average(values: number[]): number | null {
  if (values.length === 0) {
    return null;
  }
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export async function getCohortReport(cohortId: string): Promise<CohortReport> {
  const cohort = await prisma.cohort.findUnique({
    where: { id: cohortId },
    include: { course: { include: { lessons: true } } },
  });
  if (!cohort) {
    throw AppError.notFound('Потік не знайдено.');
  }

  const enrollments = await prisma.enrollment.findMany({
    where: { cohortId },
    include: { user: true, progress: true, submissions: true },
  });

  const students: CohortReportStudent[] = enrollments.map((enrollment) => {
    const grades = enrollment.submissions
      .map((submission) => submission.grade)
      .filter((grade): grade is number => grade !== null);

    return {
      userId: enrollment.user.id,
      fullName: enrollment.user.fullName,
      progressPercent: calculateProgressPercent(
        cohort.course.lessons.length,
        enrollment.progress.length,
      ),
      averageGrade: average(grades),
    };
  });

  const studentGrades = students
    .map((student) => student.averageGrade)
    .filter((grade): grade is number => grade !== null);

  return {
    cohortId,
    students,
    averagePercent: average(students.map((student) => student.progressPercent)) ?? 0,
    averageGrade: average(studentGrades),
  };
}
