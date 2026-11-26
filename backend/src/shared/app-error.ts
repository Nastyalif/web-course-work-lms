export interface AppErrorField {
  path: string;
  message: string;
}

export class AppError extends Error {
  readonly status: number;
  readonly type: string;
  readonly title: string;
  readonly detail: string;
  readonly fields?: AppErrorField[];

  constructor(
    status: number,
    type: string,
    title: string,
    detail: string,
    fields?: AppErrorField[],
  ) {
    super(detail);
    this.status = status;
    this.type = type;
    this.title = title;
    this.detail = detail;
    this.fields = fields;
  }

  static validationError(detail: string, fields: AppErrorField[]): AppError {
    return new AppError(400, '/problems/validation-error', 'Помилка валідації', detail, fields);
  }

  static unauthorized(detail: string): AppError {
    return new AppError(401, '/problems/unauthorized', 'Необхідна авторизація', detail);
  }

  static forbidden(detail: string): AppError {
    return new AppError(403, '/problems/forbidden', 'Доступ заборонено', detail);
  }

  static lessonLocked(detail: string): AppError {
    return new AppError(403, '/problems/lesson-locked', 'Урок заблоковано', detail);
  }

  static notFound(detail: string): AppError {
    return new AppError(404, '/problems/not-found', 'Ресурс не знайдено', detail);
  }

  static seatsFull(detail: string): AppError {
    return new AppError(409, '/problems/seats-full', 'Місць немає', detail);
  }

  static alreadyEnrolled(detail: string): AppError {
    return new AppError(409, '/problems/already-enrolled', 'Повторний запис', detail);
  }

  static idempotencyConflict(detail: string): AppError {
    return new AppError(409, '/problems/idempotency-conflict', 'Конфлікт ідемпотентності', detail);
  }

  static payloadTooLarge(detail: string): AppError {
    return new AppError(413, '/problems/payload-too-large', 'Файл занадто великий', detail);
  }

  static tooManyRequests(detail: string): AppError {
    return new AppError(429, '/problems/too-many-requests', 'Перевищено ліміт запитів', detail);
  }
}
