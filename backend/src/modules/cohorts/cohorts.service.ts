import { AppError } from '../../shared/app-error.js';
import { prisma } from '../../shared/prisma.js';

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
