import { UserRole } from '@prisma/client';
import { AppError } from '../../shared/app-error.js';
import { prisma } from '../../shared/prisma.js';

export interface SubmissionSummary {
  id: string;
  lessonId: string;
  fileName: string;
  submittedAt: string;
  grade: number | null;
  comment: string | null;
  gradedAt: string | null;
}

export interface SubmissionFile {
  fileName: string;
  mimeType: string;
  content: Buffer<ArrayBuffer>;
}

export interface UploadedFile {
  originalName: string;
  mimeType: string;
  buffer: Buffer<ArrayBuffer>;
}

function toSubmissionSummary(submission: {
  id: string;
  lessonId: string;
  fileName: string;
  submittedAt: Date;
  grade: number | null;
  comment: string | null;
  gradedAt: Date | null;
}): SubmissionSummary {
  return {
    id: submission.id,
    lessonId: submission.lessonId,
    fileName: submission.fileName,
    submittedAt: submission.submittedAt.toISOString(),
    grade: submission.grade,
    comment: submission.comment,
    gradedAt: submission.gradedAt ? submission.gradedAt.toISOString() : null,
  };
}

export async function createSubmission(
  userId: string,
  enrollmentId: string,
  lessonId: string,
  file: UploadedFile,
): Promise<SubmissionSummary> {
  const enrollment = await prisma.enrollment.findFirst({
    where: { id: enrollmentId, userId },
    include: { cohort: true },
  });
  if (!enrollment) {
    throw AppError.notFound('Запис не знайдено.');
  }

  const lesson = await prisma.lesson.findFirst({
    where: { id: lessonId, courseId: enrollment.cohort.courseId },
  });
  if (!lesson) {
    throw AppError.notFound('Урок не знайдено.');
  }

  const submission = await prisma.submission.upsert({
    where: { enrollmentId_lessonId: { enrollmentId, lessonId } },
    create: {
      enrollmentId,
      lessonId,
      fileName: file.originalName,
      mimeType: file.mimeType,
      content: file.buffer,
      submittedAt: new Date(),
    },
    update: {
      fileName: file.originalName,
      mimeType: file.mimeType,
      content: file.buffer,
      submittedAt: new Date(),
      grade: null,
      comment: null,
      gradedAt: null,
    },
  });

  return toSubmissionSummary(submission);
}

export async function listMySubmissions(userId: string): Promise<SubmissionSummary[]> {
  const submissions = await prisma.submission.findMany({
    where: { enrollment: { userId } },
    orderBy: [{ submittedAt: 'desc' }, { id: 'desc' }],
  });

  return submissions.map(toSubmissionSummary);
}

export async function getSubmissionFile(
  userId: string,
  role: UserRole,
  submissionId: string,
): Promise<SubmissionFile> {
  const submission = await prisma.submission.findUnique({
    where: { id: submissionId },
    include: { enrollment: { include: { cohort: { include: { course: true } } } } },
  });

  if (!submission) {
    throw AppError.notFound('Роботу не знайдено.');
  }

  const isOwner = submission.enrollment.userId === userId;
  const isCohortTeacher = submission.enrollment.cohort.course.teacherId === userId;

  if (role === UserRole.STUDENT && !isOwner) {
    throw AppError.notFound('Роботу не знайдено.');
  }
  if (role === UserRole.TEACHER && !isCohortTeacher) {
    throw AppError.notFound('Роботу не знайдено.');
  }

  return {
    fileName: submission.fileName,
    mimeType: submission.mimeType,
    content: Buffer.from(submission.content) as Buffer<ArrayBuffer>,
  };
}

export async function listCohortSubmissions(
  teacherId: string,
  cohortId: string,
): Promise<SubmissionSummary[]> {
  const cohort = await prisma.cohort.findFirst({ where: { id: cohortId, course: { teacherId } } });
  if (!cohort) {
    throw AppError.notFound('Потік не знайдено.');
  }

  const submissions = await prisma.submission.findMany({
    where: { enrollment: { cohortId } },
    orderBy: [{ submittedAt: 'asc' }],
  });

  return submissions.map(toSubmissionSummary);
}

export interface GradeInput {
  grade: number;
  comment?: string;
}

export async function gradeSubmission(
  teacherId: string,
  submissionId: string,
  input: GradeInput,
): Promise<SubmissionSummary> {
  const submission = await prisma.submission.findFirst({
    where: { id: submissionId, enrollment: { cohort: { course: { teacherId } } } },
  });
  if (!submission) {
    throw AppError.notFound('Роботу не знайдено.');
  }

  const updated = await prisma.submission.update({
    where: { id: submissionId },
    data: {
      grade: input.grade,
      comment: input.comment ?? null,
      gradedAt: new Date(),
    },
  });

  return toSubmissionSummary(updated);
}
