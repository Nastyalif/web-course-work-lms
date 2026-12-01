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
  createSubmission,
  getSubmissionFile,
  gradeSubmission,
  listCohortSubmissions,
} from '../src/modules/submissions/submissions.service.js';
import { listCohortStudents } from '../src/modules/cohorts/cohorts.service.js';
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

async function setupCourseWithEnrollment() {
  const teacher = await createUser(UserRole.TEACHER);
  const student = await createUser(UserRole.STUDENT);
  const course = await prisma.course.create({
    data: {
      title: 'Курс з роботами',
      description: 'Опис',
      level: CourseLevel.BEGINNER,
      language: CourseLanguage.UK,
      status: CourseStatus.PUBLISHED,
      teacherId: teacher.id,
    },
  });
  const lesson = await prisma.lesson.create({
    data: { courseId: course.id, position: 1, title: 'Урок 1', content: 'Зміст', isFree: true },
  });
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

  return { teacher, student, course, lesson, cohort, enrollment };
}

describe('submissions.service', () => {
  beforeEach(async () => {
    await cleanCatalogTables();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('replaces an existing submission on re-upload instead of creating a second row', async () => {
    const { student, lesson, enrollment } = await setupCourseWithEnrollment();

    await createSubmission(student.id, enrollment.id, lesson.id, {
      originalName: 'first.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('перша спроба'),
    });
    const second = await createSubmission(student.id, enrollment.id, lesson.id, {
      originalName: 'second.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('друга спроба'),
    });

    const count = await prisma.submission.count({ where: { enrollmentId: enrollment.id } });
    expect(count).toBe(1);
    expect(second.fileName).toBe('second.txt');
  });

  it('resets the grade when a submission is replaced', async () => {
    const { teacher, student, lesson, enrollment } = await setupCourseWithEnrollment();

    const first = await createSubmission(student.id, enrollment.id, lesson.id, {
      originalName: 'first.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('перша спроба'),
    });
    await gradeSubmission(teacher.id, first.id, { grade: 90, comment: 'Добре' });

    const second = await createSubmission(student.id, enrollment.id, lesson.id, {
      originalName: 'second.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('друга спроба'),
    });

    expect(second.grade).toBeNull();
    expect(second.gradedAt).toBeNull();
  });

  it('only lets the owning student or the cohort teacher download the file', async () => {
    const { teacher, student, lesson, enrollment } = await setupCourseWithEnrollment();
    const otherStudent = await createUser(UserRole.STUDENT);
    const otherTeacher = await createUser(UserRole.TEACHER);

    const submission = await createSubmission(student.id, enrollment.id, lesson.id, {
      originalName: 'homework.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('зміст роботи'),
    });

    const asOwner = await getSubmissionFile(student.id, UserRole.STUDENT, submission.id);
    expect(asOwner.fileName).toBe('homework.txt');

    const asTeacher = await getSubmissionFile(teacher.id, UserRole.TEACHER, submission.id);
    expect(asTeacher.fileName).toBe('homework.txt');

    await expect(
      getSubmissionFile(otherStudent.id, UserRole.STUDENT, submission.id),
    ).rejects.toBeInstanceOf(AppError);
    await expect(
      getSubmissionFile(otherTeacher.id, UserRole.TEACHER, submission.id),
    ).rejects.toBeInstanceOf(AppError);
  });

  it('only lets the cohort-owning teacher grade a submission', async () => {
    const { student, lesson, enrollment } = await setupCourseWithEnrollment();
    const otherTeacher = await createUser(UserRole.TEACHER);

    const submission = await createSubmission(student.id, enrollment.id, lesson.id, {
      originalName: 'homework.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('зміст роботи'),
    });

    await expect(
      gradeSubmission(otherTeacher.id, submission.id, { grade: 50 }),
    ).rejects.toBeInstanceOf(AppError);
  });

  it('lists cohort submissions and student progress only for the owning teacher', async () => {
    const { teacher, student, lesson, cohort, enrollment } = await setupCourseWithEnrollment();
    const otherTeacher = await createUser(UserRole.TEACHER);

    await createSubmission(student.id, enrollment.id, lesson.id, {
      originalName: 'homework.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('зміст роботи'),
    });

    const submissions = await listCohortSubmissions(teacher.id, cohort.id);
    expect(submissions).toHaveLength(1);

    const students = await listCohortStudents(teacher.id, cohort.id);
    expect(students).toHaveLength(1);
    expect(students[0]?.userId).toBe(student.id);

    await expect(listCohortSubmissions(otherTeacher.id, cohort.id)).rejects.toBeInstanceOf(
      AppError,
    );
    await expect(listCohortStudents(otherTeacher.id, cohort.id)).rejects.toBeInstanceOf(AppError);
  });
});
