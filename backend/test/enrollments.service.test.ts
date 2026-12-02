import { randomUUID } from 'node:crypto';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { CourseLanguage, CourseLevel, CourseStatus, UserRole } from '@prisma/client';
import { AppError } from '../src/shared/app-error.js';
import { prisma } from '../src/shared/prisma.js';
import {
  createEnrollment,
  listMyEnrollments,
} from '../src/modules/enrollments/enrollments.service.js';
import { cleanCatalogTables } from './db-helpers.js';

async function createStudent(): Promise<{ id: string }> {
  return prisma.user.create({
    data: {
      email: `student-${randomUUID()}@example.test`,
      passwordHash: 'not-a-real-hash',
      fullName: 'Студент Тестовий',
      role: UserRole.STUDENT,
    },
  });
}

async function createPublishedCohort(
  seatsTotal: number,
): Promise<{ id: string; courseId: string }> {
  const teacher = await prisma.user.create({
    data: {
      email: `teacher-${randomUUID()}@example.test`,
      passwordHash: 'not-a-real-hash',
      fullName: 'Викладач Тестовий',
      role: UserRole.TEACHER,
    },
  });
  const course = await prisma.course.create({
    data: {
      title: 'Курс для записів',
      description: 'Опис',
      level: CourseLevel.BEGINNER,
      language: CourseLanguage.UK,
      status: CourseStatus.PUBLISHED,
      teacherId: teacher.id,
    },
  });
  const cohort = await prisma.cohort.create({
    data: {
      courseId: course.id,
      startsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      endsAt: new Date(Date.now() + 37 * 24 * 60 * 60 * 1000),
      seatsTotal,
    },
  });
  return { id: cohort.id, courseId: course.id };
}

describe('enrollments.service', () => {
  beforeEach(async () => {
    await cleanCatalogTables();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('allows exactly one student to take the last seat under concurrent attempts', async () => {
    const cohort = await createPublishedCohort(1);
    const students = await Promise.all(Array.from({ length: 10 }, () => createStudent()));

    const results = await Promise.allSettled(
      students.map((student) =>
        createEnrollment({
          userId: student.id,
          cohortId: cohort.id,
          idempotencyKey: randomUUID(),
        }),
      ),
    );

    const fulfilled = results.filter((result) => result.status === 'fulfilled');
    const rejected = results.filter((result) => result.status === 'rejected');

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(9);

    for (const result of rejected) {
      if (result.status === 'rejected') {
        expect(result.reason).toBeInstanceOf(AppError);
        expect((result.reason as AppError).type).toBe('/problems/seats-full');
      }
    }

    const updatedCohort = await prisma.cohort.findUniqueOrThrow({ where: { id: cohort.id } });
    expect(updatedCohort.seatsTaken).toBe(updatedCohort.seatsTotal);

    const enrollmentCount = await prisma.enrollment.count({ where: { cohortId: cohort.id } });
    expect(enrollmentCount).toBe(1);
  }, 15000);

  it('returns the same response for a repeated idempotency key without creating a second enrollment', async () => {
    const cohort = await createPublishedCohort(5);
    const student = await createStudent();
    const idempotencyKey = randomUUID();

    const first = await createEnrollment({
      userId: student.id,
      cohortId: cohort.id,
      idempotencyKey,
    });
    const second = await createEnrollment({
      userId: student.id,
      cohortId: cohort.id,
      idempotencyKey,
    });

    expect(second.body).toEqual(first.body);

    const enrollmentCount = await prisma.enrollment.count({
      where: { userId: student.id, cohortId: cohort.id },
    });
    expect(enrollmentCount).toBe(1);
  });

  it('gives already-enrolled for a different idempotency key on a second attempt', async () => {
    const cohort = await createPublishedCohort(5);
    const student = await createStudent();

    await createEnrollment({
      userId: student.id,
      cohortId: cohort.id,
      idempotencyKey: randomUUID(),
    });

    await expect(
      createEnrollment({ userId: student.id, cohortId: cohort.id, idempotencyKey: randomUUID() }),
    ).rejects.toMatchObject({ type: '/problems/already-enrolled' });
  });

  it('gives idempotency-conflict when the same key is reused for a different cohort', async () => {
    const cohortA = await createPublishedCohort(5);
    const cohortB = await createPublishedCohort(5);
    const student = await createStudent();
    const idempotencyKey = randomUUID();

    await createEnrollment({ userId: student.id, cohortId: cohortA.id, idempotencyKey });

    await expect(
      createEnrollment({ userId: student.id, cohortId: cohortB.id, idempotencyKey }),
    ).rejects.toMatchObject({ type: '/problems/idempotency-conflict' });
  });

  it('lists enrollments for the student with a zero percent progress for a fresh enrollment', async () => {
    const cohort = await createPublishedCohort(5);
    const student = await createStudent();

    await createEnrollment({
      userId: student.id,
      cohortId: cohort.id,
      idempotencyKey: randomUUID(),
    });

    const enrollments = await listMyEnrollments(student.id);
    expect(enrollments).toHaveLength(1);
    expect(enrollments[0]?.progressPercent).toBe(0);
    expect(enrollments[0]?.cohortId).toBe(cohort.id);
  });
});
