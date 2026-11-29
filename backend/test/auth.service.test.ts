import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { AppError } from '../src/shared/app-error.js';
import { prisma } from '../src/shared/prisma.js';
import {
  login,
  logout,
  refreshSession,
  registerStudent,
} from '../src/modules/auth/auth.service.js';
import { cleanCatalogTables } from './db-helpers.js';

describe('auth.service', () => {
  beforeEach(async () => {
    await cleanCatalogTables();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('registers a student and issues tokens', async () => {
    const result = await registerStudent({
      email: 'student.one@example.test',
      password: 'Demo12345!',
      fullName: 'Студент Тестовий',
    });

    expect(result.user.role).toBe('STUDENT');
    expect(result.accessToken).toBeTypeOf('string');
    expect(result.refreshToken).toBeTypeOf('string');
  });

  it('rejects registration with a duplicate email', async () => {
    await registerStudent({
      email: 'duplicate@example.test',
      password: 'Demo12345!',
      fullName: 'Перший Студент',
    });

    await expect(
      registerStudent({
        email: 'duplicate@example.test',
        password: 'Demo12345!',
        fullName: 'Другий Студент',
      }),
    ).rejects.toBeInstanceOf(AppError);
  });

  it('logs in with correct credentials and rejects wrong password', async () => {
    await registerStudent({
      email: 'login.test@example.test',
      password: 'Demo12345!',
      fullName: 'Студент Логін',
    });

    const result = await login({ email: 'login.test@example.test', password: 'Demo12345!' });
    expect(result.user.email).toBe('login.test@example.test');

    await expect(
      login({ email: 'login.test@example.test', password: 'wrong-password' }),
    ).rejects.toBeInstanceOf(AppError);
  });

  it('rotates the refresh token and revokes the previous one', async () => {
    const registered = await registerStudent({
      email: 'refresh.test@example.test',
      password: 'Demo12345!',
      fullName: 'Студент Рефреш',
    });

    const refreshed = await refreshSession(registered.refreshToken);
    expect(refreshed.refreshToken).not.toBe(registered.refreshToken);

    await expect(refreshSession(registered.refreshToken)).rejects.toBeInstanceOf(AppError);
  });

  it('revokes the refresh token on logout', async () => {
    const registered = await registerStudent({
      email: 'logout.test@example.test',
      password: 'Demo12345!',
      fullName: 'Студент Логаут',
    });

    await logout(registered.refreshToken);

    await expect(refreshSession(registered.refreshToken)).rejects.toBeInstanceOf(AppError);
  });
});
