import { describe, expect, it } from 'vitest';
import { AppError } from '../src/shared/app-error.js';
import { toProblemDocument } from '../src/http/problem.js';

describe('toProblemDocument', () => {
  it('maps a known AppError to its problem fields', () => {
    const error = AppError.seatsFull('Місць на потоці більше немає.');
    const document = toProblemDocument(error, '/api/cohorts/1/enrollments', 'req-1');

    expect(document).toEqual({
      type: '/problems/seats-full',
      title: 'Місць немає',
      status: 409,
      detail: 'Місць на потоці більше немає.',
      instance: '/api/cohorts/1/enrollments',
      requestId: 'req-1',
      errors: undefined,
    });
  });

  it('includes field errors for validation failures', () => {
    const error = AppError.validationError('Дані запиту не пройшли перевірку.', [
      { path: 'email', message: 'Невірний формат електронної пошти' },
    ]);
    const document = toProblemDocument(error, '/api/auth/register', 'req-2');

    expect(document.status).toBe(400);
    expect(document.errors).toEqual([
      { path: 'email', message: 'Невірний формат електронної пошти' },
    ]);
  });

  it('maps an unknown error to a generic internal-error without leaking details', () => {
    const error = new Error('something exploded with a secret stack trace');
    const document = toProblemDocument(error, '/api/courses', 'req-3');

    expect(document).toEqual({
      type: '/problems/internal-error',
      title: 'Внутрішня помилка сервера',
      status: 500,
      detail: 'Сталася непередбачена помилка. Спробуйте пізніше.',
      instance: '/api/courses',
      requestId: 'req-3',
    });
    expect(JSON.stringify(document)).not.toContain('secret stack trace');
  });
});
