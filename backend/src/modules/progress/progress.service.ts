import { EnrollmentStatus, UserRole } from '@prisma/client';
import type { AuthenticatedUser } from '../../http/auth.middleware.js';
import { AppError } from '../../shared/app-error.js';
import { calculateProgressPercent } from '../../shared/progress.js';
import { prisma } from '../../shared/prisma.js';
import { toLessonDetail, type LessonDetail } from '../courses/courses.service.js';

export interface ProgressResult {
  completedLessonIds: string[];
  percent: number;
}

type EnrollmentWithCourseLessons = {
  id: string;
  cohort: {
    course: {
      sequentialAccess: boolean;
      lessons: { id: string; position: number }[];
    };
  };
};

async function loadOwnedEnrollment(
  userId: string,
  enrollmentId: string,
): Promise<EnrollmentWithCourseLessons> {
  const enrollment = await prisma.enrollment.findFirst({
    where: { id: enrollmentId, userId },
    include: { cohort: { include: { course: { include: { lessons: true } } } } },
  });
  if (!enrollment) {
    throw AppError.notFound('Запис не знайдено.');
  }
  return enrollment;
}

async function buildProgressResult(
  enrollmentId: string,
  totalLessons: number,
): Promise<ProgressResult> {
  const progress = await prisma.lessonProgress.findMany({ where: { enrollmentId } });
  return {
    completedLessonIds: progress.map((entry) => entry.lessonId),
    percent: calculateProgressPercent(totalLessons, progress.length),
  };
}

async function assertSequentialAccess(
  enrollmentId: string,
  course: { sequentialAccess: boolean; lessons: { id: string; position: number }[] },
  lesson: { id: string; position: number },
): Promise<void> {
  if (!course.sequentialAccess || lesson.position <= 1) {
    return;
  }

  const previousLesson = course.lessons.find((entry) => entry.position === lesson.position - 1);
  if (!previousLesson) {
    return;
  }

  const completedPrevious = await prisma.lessonProgress.findUnique({
    where: { enrollmentId_lessonId: { enrollmentId, lessonId: previousLesson.id } },
  });

  if (!completedPrevious) {
    throw AppError.lessonLocked('Спершу пройдіть попередній урок.');
  }
}

export async function getProgressForOwner(
  userId: string,
  enrollmentId: string,
): Promise<ProgressResult> {
  const enrollment = await loadOwnedEnrollment(userId, enrollmentId);
  return buildProgressResult(enrollmentId, enrollment.cohort.course.lessons.length);
}

export async function markLessonComplete(
  userId: string,
  enrollmentId: string,
  lessonId: string,
): Promise<ProgressResult> {
  const enrollment = await loadOwnedEnrollment(userId, enrollmentId);
  const course = enrollment.cohort.course;
  const lesson = course.lessons.find((entry) => entry.id === lessonId);
  if (!lesson) {
    throw AppError.notFound('Урок не знайдено.');
  }

  await assertSequentialAccess(enrollmentId, course, lesson);

  await prisma.lessonProgress.upsert({
    where: { enrollmentId_lessonId: { enrollmentId, lessonId } },
    create: { enrollmentId, lessonId, completedAt: new Date() },
    update: {},
  });

  return buildProgressResult(enrollmentId, course.lessons.length);
}

export async function unmarkLessonComplete(
  userId: string,
  enrollmentId: string,
  lessonId: string,
): Promise<ProgressResult> {
  const enrollment = await loadOwnedEnrollment(userId, enrollmentId);

  await prisma.lessonProgress.deleteMany({ where: { enrollmentId, lessonId } });

  return buildProgressResult(enrollmentId, enrollment.cohort.course.lessons.length);
}

export async function getLessonForUser(
  lessonId: string,
  user: AuthenticatedUser | undefined,
): Promise<LessonDetail> {
  const lesson = await prisma.lesson.findUnique({
    where: { id: lessonId },
    include: { materials: true, course: { include: { lessons: true } } },
  });

  if (!lesson) {
    throw AppError.notFound('Урок не знайдено або він недоступний.');
  }

  if (lesson.isFree) {
    return toLessonDetail(lesson);
  }

  if (!user) {
    throw AppError.notFound('Урок не знайдено або він недоступний.');
  }

  if (user.role === UserRole.ADMIN) {
    return toLessonDetail(lesson);
  }

  if (user.role === UserRole.TEACHER) {
    if (lesson.course.teacherId === user.id) {
      return toLessonDetail(lesson);
    }
    throw AppError.notFound('Урок не знайдено або він недоступний.');
  }

  const enrollment = await prisma.enrollment.findFirst({
    where: {
      userId: user.id,
      status: EnrollmentStatus.ACTIVE,
      cohort: { courseId: lesson.courseId },
    },
  });

  if (!enrollment) {
    throw AppError.notFound('Урок не знайдено або він недоступний.');
  }

  await assertSequentialAccess(enrollment.id, lesson.course, lesson);

  return toLessonDetail(lesson);
}
