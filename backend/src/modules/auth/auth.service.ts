import { createHash, randomBytes } from 'node:crypto';
import argon2 from 'argon2';
import jwt from 'jsonwebtoken';
import { UserRole, type User } from '@prisma/client';
import { env } from '../../config/env.js';
import { AppError } from '../../shared/app-error.js';
import { prisma } from '../../shared/prisma.js';

const ACCESS_TOKEN_TTL = '15m';
const REFRESH_TOKEN_BYTES = 48;
export const REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const REFRESH_TOKEN_COOKIE_NAME = 'refresh_token';
export const REFRESH_TOKEN_COOKIE_PATH = '/api/auth';

export interface UserPublic {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  bio: string | null;
}

export interface AuthResult {
  user: UserPublic;
  accessToken: string;
  refreshToken: string;
}

export interface RegisterInput {
  email: string;
  password: string;
  fullName: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

function hashToken(rawToken: string): string {
  return createHash('sha256').update(rawToken).digest('hex');
}

function toUserPublic(user: User): UserPublic {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    bio: user.bio,
  };
}

async function issueTokens(userId: string, role: UserRole): Promise<Omit<AuthResult, 'user'>> {
  const accessToken = jwt.sign({ sub: userId, role }, env.jwtSecret, {
    expiresIn: ACCESS_TOKEN_TTL,
  });
  const refreshToken = randomBytes(REFRESH_TOKEN_BYTES).toString('base64url');

  await prisma.refreshToken.create({
    data: {
      userId,
      tokenHash: hashToken(refreshToken),
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
    },
  });

  return { accessToken, refreshToken };
}

export async function registerStudent(input: RegisterInput): Promise<AuthResult> {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) {
    throw AppError.validationError('Дані запиту не пройшли перевірку.', [
      { path: 'email', message: 'Ця електронна пошта вже зареєстрована.' },
    ]);
  }

  const passwordHash = await argon2.hash(input.password);
  const user = await prisma.user.create({
    data: {
      email: input.email,
      passwordHash,
      fullName: input.fullName,
      role: UserRole.STUDENT,
    },
  });

  const tokens = await issueTokens(user.id, user.role);
  return { user: toUserPublic(user), ...tokens };
}

export async function login(input: LoginInput): Promise<AuthResult> {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  if (!user) {
    throw AppError.unauthorized('Невірний email або пароль.');
  }

  const passwordValid = await argon2.verify(user.passwordHash, input.password);
  if (!passwordValid) {
    throw AppError.unauthorized('Невірний email або пароль.');
  }

  const tokens = await issueTokens(user.id, user.role);
  return { user: toUserPublic(user), ...tokens };
}

export async function refreshSession(rawToken: string | undefined): Promise<AuthResult> {
  if (!rawToken) {
    throw AppError.unauthorized('Відсутній токен оновлення.');
  }

  const tokenHash = hashToken(rawToken);
  const record = await prisma.refreshToken.findUnique({ where: { tokenHash } });

  if (!record || record.revokedAt || record.expiresAt < new Date()) {
    throw AppError.unauthorized('Сесію потрібно оновити, увійдіть знову.');
  }

  const user = await prisma.user.findUnique({ where: { id: record.userId } });
  if (!user) {
    throw AppError.unauthorized('Сесію потрібно оновити, увійдіть знову.');
  }

  await prisma.refreshToken.update({
    where: { id: record.id },
    data: { revokedAt: new Date() },
  });

  const tokens = await issueTokens(user.id, user.role);
  return { user: toUserPublic(user), ...tokens };
}

export async function logout(rawToken: string | undefined): Promise<void> {
  if (!rawToken) {
    return;
  }

  await prisma.refreshToken.updateMany({
    where: { tokenHash: hashToken(rawToken), revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function getMe(userId: string): Promise<UserPublic> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw AppError.notFound('Користувача не знайдено.');
  }
  return toUserPublic(user);
}
