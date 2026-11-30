import type { UserRole } from '@prisma/client';
import jwt from 'jsonwebtoken';
import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.js';
import { AppError } from '../shared/app-error.js';

export interface AuthenticatedUser {
  id: string;
  role: UserRole;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

interface AccessTokenPayload {
  sub: string;
  role: UserRole;
}

function isAccessTokenPayload(payload: unknown): payload is AccessTokenPayload {
  return (
    typeof payload === 'object' &&
    payload !== null &&
    typeof (payload as Record<string, unknown>).sub === 'string' &&
    typeof (payload as Record<string, unknown>).role === 'string'
  );
}

export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  const token = header?.startsWith('Bearer ') ? header.slice('Bearer '.length) : undefined;

  if (!token) {
    next(AppError.unauthorized('Необхідно передати токен авторизації.'));
    return;
  }

  try {
    const payload = jwt.verify(token, env.jwtSecret);
    if (!isAccessTokenPayload(payload)) {
      next(AppError.unauthorized('Недійсний токен авторизації.'));
      return;
    }
    req.user = { id: payload.sub, role: payload.role };
    next();
  } catch {
    next(AppError.unauthorized('Недійсний або просрочений токен авторизації.'));
  }
}

export function optionalAuthenticate(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  const token = header?.startsWith('Bearer ') ? header.slice('Bearer '.length) : undefined;

  if (!token) {
    next();
    return;
  }

  try {
    const payload = jwt.verify(token, env.jwtSecret);
    if (isAccessTokenPayload(payload)) {
      req.user = { id: payload.sub, role: payload.role };
    }
  } catch {
    req.user = undefined;
  }
  next();
}

export function requireUser(req: Request): AuthenticatedUser {
  if (!req.user) {
    throw AppError.unauthorized('Необхідно передати токен авторизації.');
  }
  return req.user;
}

export function requireRole(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(AppError.unauthorized('Необхідно передати токен авторизації.'));
      return;
    }
    if (!roles.includes(req.user.role)) {
      next(AppError.forbidden('Ваша роль не має прав на цю дію.'));
      return;
    }
    next();
  };
}
