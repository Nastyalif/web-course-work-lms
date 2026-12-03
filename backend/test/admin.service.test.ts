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
  assignCourseTeacher,
  getCohortReport,
  listAllCourses,
  listTeachers,
  setCoursePublication,
} from '../src/modules/admin/admin.service.js';
import { cleanCatalogTables } from './db-helpers.js';

async function createUser(role: UserRole): Promise<{ id: string; fullName: string }> {
  return prisma.user.create({
    data: {
      email: `user-${randomUUID()}@example.test`,
      passwordHash: 'not-a-real-hash',
      fullName: `Тестовий ${role}`,
      role,
    },
  });
}

describe('admin.service', () => {
  beforeEach(async () => {
    await cleanCatalogTables();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('lists all courses regardless of status', async () => {
    const teacher = await createUser(UserRole.TEACHER);
    await prisma.course.create({
      data: {
        title: 'Опублікований курс',
        description: 'Опис',
        level: CourseLevel.BEGINNER,
        language: CourseLanguage.UK,
        status: CourseStatus.PUBLISHED,
        teacherId: teacher.id,
      },
    });
    await prisma.course.create({
      data: {
        title: 'Чернетка курсу',
        description: 'Опис',
        level: CourseLevel.BEGINNER,
        language: CourseLanguage.UK,
        status: CourseStatus.DRAFT,
        teacherId: teacher.id,
      },
    });

    const page = await listAllCourses({});
    expect(page.total).toBe(2);
    expect(page.items.map((item) => item.status).sort()).toEqual(
      [CourseStatus.DRAFT, CourseStatus.PUBLISHED].sort(),
    );
  });

  it('publishes and unpublishes a course', async () => {
    const teacher = await createUser(UserRole.TEACHER);
    const course = await prisma.course.create({
      data: {
        title: 'Курс на публікацію',
        description: 'Опис',
        level: CourseLevel.BEGINNER,
        language: CourseLanguage.UK,
        status: CourseStatus.DRAFT,
        teacherId: teacher.id,
      },
    });

    const published = await setCoursePublication(course.id, CourseStatus.PUBLISHED);
    expect(published.status).toBe(CourseStatus.PUBLISHED);

    const unpublished = await setCoursePublication(course.id, CourseStatus.DRAFT);
    expect(unpublished.status).toBe(CourseStatus.DRAFT);
  });

  it('assigns a new teacher to a course and rejects a non-teacher user', async () => {
    const originalTeacher = await createUser(UserRole.TEACHER);
    const newTeacher = await createUser(UserRole.TEACHER);
    const student = await createUser(UserRole.STUDENT);
    const course = await prisma.course.create({
      data: {
        title: 'Курс для перепризначення',
        description: 'Опис',
        level: CourseLevel.BEGINNER,
        language: CourseLanguage.UK,
        status: CourseStatus.PUBLISHED,
        teacherId: originalTeacher.id,
      },
    });

    const updated = await assignCourseTeacher(course.id, newTeacher.id);
    expect(updated.teacher.id).toBe(newTeacher.id);

    await expect(assignCourseTeacher(course.id, student.id)).rejects.toBeInstanceOf(AppError);
  });

  it('lists only users with the teacher role', async () => {
    await createUser(UserRole.TEACHER);
    await createUser(UserRole.STUDENT);
    await createUser(UserRole.ADMIN);

    const teachers = await listTeachers();
    expect(teachers).toHaveLength(1);
  });

  it('builds a cohort report with progress and average grade', async () => {
    const teacher = await createUser(UserRole.TEACHER);
    const studentGraded = await createUser(UserRole.STUDENT);
    const studentUngraded = await createUser(UserRole.STUDENT);

    const course = await prisma.course.create({
      data: {
        title: 'Курс зі звітом',
        description: 'Опис',
        level: CourseLevel.BEGINNER,
        language: CourseLanguage.UK,
        status: CourseStatus.PUBLISHED,
        teacherId: teacher.id,
      },
    });
    const lesson1 = await prisma.lesson.create({
      data: { courseId: course.id, position: 1, title: 'Урок 1', content: 'Зміст', isFree: true },
    });
    await prisma.lesson.create({
      data: {
        courseId: course.id,
        position: 2,
        title: 'Урок 2',
        content: 'Зміст',
        isFree: false,
      },
    });
    const cohort = await prisma.cohort.create({
      data: {
        courseId: course.id,
        startsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        endsAt: new Date(Date.now() + 37 * 24 * 60 * 60 * 1000),
        seatsTotal: 10,
      },
    });
    const enrollmentGraded = await prisma.enrollment.create({
      data: {
        userId: studentGraded.id,
        cohortId: cohort.id,
        status: EnrollmentStatus.ACTIVE,
        enrolledAt: new Date(),
      },
    });
    await prisma.enrollment.create({
      data: {
        userId: studentUngraded.id,
        cohortId: cohort.id,
        status: EnrollmentStatus.ACTIVE,
        enrolledAt: new Date(),
      },
    });
    await prisma.lessonProgress.create({
      data: { enrollmentId: enrollmentGraded.id, lessonId: lesson1.id, completedAt: new Date() },
    });
    await prisma.submission.create({
      data: {
        enrollmentId: enrollmentGraded.id,
        lessonId: lesson1.id,
        fileName: 'homework.txt',
        mimeType: 'text/plain',
        content: Buffer.from('зміст'),
        submittedAt: new Date(),
        grade: 80,
        gradedAt: new Date(),
      },
    });

    const report = await getCohortReport(cohort.id);
    expect(report.students).toHaveLength(2);

    const gradedEntry = report.students.find((entry) => entry.userId === studentGraded.id);
    expect(gradedEntry?.progressPercent).toBe(50);
    expect(gradedEntry?.averageGrade).toBe(80);

    const ungradedEntry = report.students.find((entry) => entry.userId === studentUngraded.id);
    expect(ungradedEntry?.progressPercent).toBe(0);
    expect(ungradedEntry?.averageGrade).toBeNull();

    expect(report.averageGrade).toBe(80);
  });
});
