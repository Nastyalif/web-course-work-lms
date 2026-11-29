import { prisma } from '../src/shared/prisma.js';

export async function cleanAuthTables(): Promise<void> {
  await prisma.refreshToken.deleteMany();
  await prisma.idempotencyKey.deleteMany();
  await prisma.user.deleteMany();
}

export async function cleanCatalogTables(): Promise<void> {
  await prisma.submission.deleteMany();
  await prisma.lessonProgress.deleteMany();
  await prisma.enrollment.deleteMany();
  await prisma.cohort.deleteMany();
  await prisma.material.deleteMany();
  await prisma.lesson.deleteMany();
  await prisma.courseTopic.deleteMany();
  await prisma.course.deleteMany();
  await prisma.topic.deleteMany();
  await cleanAuthTables();
}
