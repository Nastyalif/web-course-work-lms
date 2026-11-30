import { randomUUID } from 'node:crypto';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import {
  CourseLanguage,
  CourseLevel,
  CourseStatus,
  EnrollmentStatus,
  UserRole,
} from '@prisma/client';
import { AppError } from '../src/shared/app-error.js';
import { prisma } from '../src/shared/prisma.js';
import {
  getLessonForUser,
  getProgressForOwner,
  markLessonComplete,
  unmarkLessonComplete,
} from '../src/modules/progress/progress.service.js';
import { cleanCatalogTables } from './db-helpers.js';

async function createUser(role: UserRole): Promise<{ id: string }> {
  return prisma.user.create({
    data: {
      email: `user-${randomUUID()}@example.test`,
      passwordHash: 'not-a-real-hash',
      fullName: 'Тестовий Користувач',
      role,
    },
  });
}

async function createSequentialCourseWithEnrollment() {
  const teacher = await createUser(UserRole.TEACHER);
  const student = await createUser(UserRole.STUDENT);
  const course = await prisma.course.create({
    data: {
      title: 'Курс з послідовним доступом',
      description: 'Опис',
      level: CourseLevel.BEGINNER,
      language: CourseLanguage.UK,
      status: CourseStatus.PUBLISHED,
      sequentialAccess: true,
      teacherId: teacher.id,
    },
  });
  const [lesson1, lesson2, lesson3] = await Promise.all([
    prisma.lesson.create({
      data: { courseId: course.id, position: 1, title: 'Урок 1', content: 'Зміст', isFree: true },
    }),
    prisma.lesson.create({
      data: {
        courseId: course.id,
        position: 2,
        title: 'Урок 2',
        content: 'Зміст',
        isFree: false,
      },
    }),
    prisma.lesson.create({
      data: {
        courseId: course.id,
        position: 3,
        title: 'Урок 3',
        content: 'Зміст',
        isFree: false,
      },
    }),
  ]);
  const cohort = await prisma.cohort.create({
    data: {
      courseId: course.id,
      startsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      endsAt: new Date(Date.now() + 37 * 24 * 60 * 60 * 1000),
      seatsTotal: 10,
    },
  });
  const enrollment = await prisma.enrollment.create({
    data: {
      userId: student.id,
      cohortId: cohort.id,
      status: EnrollmentStatus.ACTIVE,
      enrolledAt: new Date(),
    },
  });

  return { teacher, student, course, lesson1, lesson2, lesson3, cohort, enrollment };
}

describe('progress.service', () => {
  beforeEach(async () => {
    await cleanCatalogTables();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('blocks marking a later lesson complete before the previous one in a sequential course', async () => {
    const { student, lesson2, enrollment } = await createSequentialCourseWithEnrollment();

    await expect(markLessonComplete(student.id, enrollment.id, lesson2.id)).rejects.toMatchObject({
      type: '/problems/lesson-locked',
    });
  });

  it('allows marking the next lesson after the previous one is completed and updates percent', async () => {
    const { student, lesson1, lesson2, enrollment } = await createSequentialCourseWithEnrollment();

    await markLessonComplete(student.id, enrollment.id, lesson1.id);
    const afterFirst = await markLessonComplete(student.id, enrollment.id, lesson2.id);

    expect(afterFirst.completedLessonIds.sort()).toEqual([lesson1.id, lesson2.id].sort());
    expect(afterFirst.percent).toBe(67);
  });

  it('recomputes percent after unmarking a lesson', async () => {
    const { student, lesson1, enrollment } = await createSequentialCourseWithEnrollment();

    await markLessonComplete(student.id, enrollment.id, lesson1.id);
    const afterUnmark = await unmarkLessonComplete(student.id, enrollment.id, lesson1.id);

    expect(afterUnmark.completedLessonIds).toEqual([]);
    expect(afterUnmark.percent).toBe(0);
  });

  it('matches getProgressForOwner with the result of marking lessons', async () => {
    const { student, lesson1, enrollment } = await createSequentialCourseWithEnrollment();

    await markLessonComplete(student.id, enrollment.id, lesson1.id);
    const progress = await getProgressForOwner(student.id, enrollment.id);

    expect(progress.completedLessonIds).toEqual([lesson1.id]);
    expect(progress.percent).toBe(33);
  });

  it('allows anyone to view a free lesson without authentication', async () => {
    const { lesson1 } = await createSequentialCourseWithEnrollment();

    const lesson = await getLessonForUser(lesson1.id, undefined);
    expect(lesson.title).toBe('Урок 1');
  });

  it('hides a paid lesson from an anonymous visitor', async () => {
    const { lesson2 } = await createSequentialCourseWithEnrollment();

    await expect(getLessonForUser(lesson2.id, undefined)).rejects.toBeInstanceOf(AppError);
  });

  it('hides a paid lesson from a student without an active enrollment', async () => {
    const { lesson2 } = await createSequentialCourseWithEnrollment();
    const outsider = await createUser(UserRole.STUDENT);

    await expect(
      getLessonForUser(lesson2.id, { id: outsider.id, role: UserRole.STUDENT }),
    ).rejects.toBeInstanceOf(AppError);
  });

  it('locks a paid lesson for an enrolled student until the previous one is done', async () => {
    const { student, lesson2 } = await createSequentialCourseWithEnrollment();

    await expect(
      getLessonForUser(lesson2.id, { id: student.id, role: UserRole.STUDENT }),
    ).rejects.toMatchObject({ type: '/problems/lesson-locked' });
  });

  it('lets the owning teacher and an admin view a paid lesson regardless of progress', async () => {
    const { teacher, lesson2 } = await createSequentialCourseWithEnrollment();
    const admin = await createUser(UserRole.ADMIN);

    const asTeacher = await getLessonForUser(lesson2.id, {
      id: teacher.id,
      role: UserRole.TEACHER,
    });
    expect(asTeacher.title).toBe('Урок 2');

    const asAdmin = await getLessonForUser(lesson2.id, { id: admin.id, role: UserRole.ADMIN });
    expect(asAdmin.title).toBe('Урок 2');

    const otherTeacher = await createUser(UserRole.TEACHER);
    await expect(
      getLessonForUser(lesson2.id, { id: otherTeacher.id, role: UserRole.TEACHER }),
    ).rejects.toBeInstanceOf(AppError);
  });
});
