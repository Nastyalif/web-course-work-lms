import { AppError, type AppErrorField } from '../shared/app-error.js';

export interface ProblemDocument {
  type: string;
  title: string;
  status: number;
  detail: string;
  instance: string;
  requestId: string;
  errors?: AppErrorField[];
}

export function toProblemDocument(
  error: unknown,
  instance: string,
  requestId: string,
): ProblemDocument {
  if (error instanceof AppError) {
    return {
      type: error.type,
      title: error.title,
      status: error.status,
      detail: error.detail,
      instance,
      requestId,
      errors: error.fields,
    };
  }

  return {
    type: '/problems/internal-error',
    title: 'Внутрішня помилка сервера',
    status: 500,
    detail: 'Сталася непередбачена помилка. Спробуйте пізніше.',
    instance,
    requestId,
  };
}
