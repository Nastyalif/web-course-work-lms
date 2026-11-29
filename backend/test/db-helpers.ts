import { prisma } from '../src/shared/prisma.js';

export async function cleanAuthTables(): Promise<void> {
  await prisma.refreshToken.deleteMany();
  await prisma.idempotencyKey.deleteMany();
  await prisma.user.deleteMany();
}
