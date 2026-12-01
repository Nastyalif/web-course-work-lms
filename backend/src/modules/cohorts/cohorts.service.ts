import { AppError } from '../../shared/app-error.js';
import { calculateProgressPercent } from '../../shared/progress.js';
import { prisma } from '../../shared/prisma.js';

export interface CohortStudent {
  userId: string;
  fullName: string;
  email: string;
  progressPercent: number;
}

export interface CohortSummary {
  id: string;
  startsAt: Date;
  endsAt: Date;
  seatsTotal: number;
  seatsTaken: number;
}

export interface CreateCohortInput {
  startsAt: Date;
  endsAt: Date;
  seatsTotal: number;
}

function toCohortSummary(cohort: {
  id: string;
  startsAt: Date;
  endsAt: Date;
  seatsTotal: number;
  seatsTaken: number;
}): CohortSummary {
  return {
    id: cohort.id,
    startsAt: cohort.startsAt,
    endsAt: cohort.endsAt,
    seatsTotal: cohort.seatsTotal,
    seatsTaken: cohort.seatsTaken,
  };
}

export async function createCohort(
  teacherId: string,
  courseId: string,
  input: CreateCohortInput,
): Promise<CohortSummary> {
  const course = await prisma.course.findFirst({ where: { id: courseId, teacherId } });
  if (!course) {
    throw AppError.notFound('Курс не знайдено.');
  }

  const cohort = await prisma.cohort.create({
    data: {
      courseId,
      startsAt: input.startsAt,
      endsAt: input.endsAt,
      seatsTotal: input.seatsTotal,
    },
  });

  return toCohortSummary(cohort);
}

export async function listCohortStudents(
  teacherId: string,
  cohortId: string,
): Promise<CohortStudent[]> {
  const cohort = await prisma.cohort.findFirst({
    where: { id: cohortId, course: { teacherId } },
    include: { course: { include: { lessons: true } } },
  });
  if (!cohort) {
    throw AppError.notFound('Потік не знайдено.');
  }

  const enrollments = await prisma.enrollment.findMany({
    where: { cohortId },
    include: { user: true, progress: true },
  });

  return enrollments.map((enrollment) => ({
    userId: enrollment.user.id,
    fullName: enrollment.user.fullName,
    email: enrollment.user.email,
    progressPercent: calculateProgressPercent(
      cohort.course.lessons.length,
      enrollment.progress.length,
    ),
  }));
}
