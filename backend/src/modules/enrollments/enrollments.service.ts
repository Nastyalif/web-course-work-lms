import { CourseStatus, EnrollmentStatus, Prisma } from '@prisma/client';
import { AppError } from '../../shared/app-error.js';
import { hashRequest } from '../../shared/request-hash.js';
import { prisma } from '../../shared/prisma.js';

export interface EnrollmentSummary {
  id: string;
  cohortId: string;
  course: { id: string; title: string };
  status: EnrollmentStatus;
  enrolledAt: string;
  progressPercent: number;
}

export interface CreateEnrollmentInput {
  userId: string;
  cohortId: string;
  idempotencyKey: string;
}

export interface CreateEnrollmentResult {
  status: number;
  body: EnrollmentSummary;
}

function computeProgressPercent(totalLessons: number, completedLessons: number): number {
  if (totalLessons === 0) {
    return 0;
  }
  return Math.round((100 * completedLessons) / totalLessons);
}

export async function createEnrollment(
  input: CreateEnrollmentInput,
): Promise<CreateEnrollmentResult> {
  const requestHash = hashRequest({ cohortId: input.cohortId });

  return prisma.$transaction(async (tx) => {
    const existingKey = await tx.idempotencyKey.findUnique({
      where: { userId_key: { userId: input.userId, key: input.idempotencyKey } },
    });

    if (existingKey) {
      if (existingKey.requestHash !== requestHash) {
        throw AppError.idempotencyConflict(
          'Той самий ключ ідемпотентності вже використано з іншим запитом.',
        );
      }
      return {
        status: existingKey.statusCode,
        body: existingKey.responseBody as unknown as EnrollmentSummary,
      };
    }

    const cohort = await tx.cohort.findUnique({
      where: { id: input.cohortId },
      include: { course: true },
    });

    if (
      !cohort ||
      cohort.course.status !== CourseStatus.PUBLISHED ||
      cohort.startsAt <= new Date()
    ) {
      throw AppError.notFound('Потік не знайдено або запис на нього закрито.');
    }

    const updatedRows =
      await tx.$executeRaw`UPDATE "Cohort" SET "seatsTaken" = "seatsTaken" + 1 WHERE id = ${input.cohortId} AND "seatsTaken" < "seatsTotal"`;

    if (updatedRows === 0) {
      throw AppError.seatsFull('На цьому потоці вже немає вільних місць.');
    }

    let enrollment;
    try {
      enrollment = await tx.enrollment.create({
        data: {
          userId: input.userId,
          cohortId: input.cohortId,
          status: EnrollmentStatus.ACTIVE,
          enrolledAt: new Date(),
        },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw AppError.alreadyEnrolled('Ви вже записані на цей потік.');
      }
      throw error;
    }

    const body: EnrollmentSummary = {
      id: enrollment.id,
      cohortId: enrollment.cohortId,
      course: { id: cohort.course.id, title: cohort.course.title },
      status: enrollment.status,
      enrolledAt: enrollment.enrolledAt.toISOString(),
      progressPercent: 0,
    };

    await tx.idempotencyKey.create({
      data: {
        userId: input.userId,
        key: input.idempotencyKey,
        requestHash,
        statusCode: 201,
        responseBody: body as unknown as Prisma.InputJsonValue,
      },
    });

    return { status: 201, body };
  });
}

export async function listMyEnrollments(userId: string): Promise<EnrollmentSummary[]> {
  const enrollments = await prisma.enrollment.findMany({
    where: { userId },
    include: {
      cohort: { include: { course: { include: { lessons: true } } } },
      progress: true,
    },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
  });

  return enrollments.map((enrollment) => ({
    id: enrollment.id,
    cohortId: enrollment.cohortId,
    course: { id: enrollment.cohort.course.id, title: enrollment.cohort.course.title },
    status: enrollment.status,
    enrolledAt: enrollment.enrolledAt.toISOString(),
    progressPercent: computeProgressPercent(
      enrollment.cohort.course.lessons.length,
      enrollment.progress.length,
    ),
  }));
}
