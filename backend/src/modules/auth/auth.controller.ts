import type { Request, Response } from 'express';
import { env } from '../../config/env.js';
import { AppError } from '../../shared/app-error.js';
import { getCookie } from '../../shared/cookies.js';
import {
  REFRESH_TOKEN_COOKIE_NAME,
  REFRESH_TOKEN_COOKIE_PATH,
  REFRESH_TOKEN_TTL_MS,
  getMe,
  login,
  logout,
  refreshSession,
  registerStudent,
  type AuthResult,
} from './auth.service.js';

function setRefreshCookie(res: Response, refreshToken: string): void {
  res.cookie(REFRESH_TOKEN_COOKIE_NAME, refreshToken, {
    httpOnly: true,
    secure: env.nodeEnv === 'production',
    sameSite: 'lax',
    path: REFRESH_TOKEN_COOKIE_PATH,
    maxAge: REFRESH_TOKEN_TTL_MS,
  });
}

function clearRefreshCookie(res: Response): void {
  res.clearCookie(REFRESH_TOKEN_COOKIE_NAME, { path: REFRESH_TOKEN_COOKIE_PATH });
}

function sendAuthResult(res: Response, status: number, result: AuthResult): void {
  setRefreshCookie(res, result.refreshToken);
  res.status(status).json({ accessToken: result.accessToken, user: result.user });
}

export async function register(req: Request, res: Response): Promise<void> {
  const result = await registerStudent(req.body);
  sendAuthResult(res, 201, result);
}

export async function loginHandler(req: Request, res: Response): Promise<void> {
  const result = await login(req.body);
  sendAuthResult(res, 200, result);
}

export async function refresh(req: Request, res: Response): Promise<void> {
  const rawToken = getCookie(req.headers.cookie, REFRESH_TOKEN_COOKIE_NAME);
  const result = await refreshSession(rawToken);
  sendAuthResult(res, 200, result);
}

export async function logoutHandler(req: Request, res: Response): Promise<void> {
  const rawToken = getCookie(req.headers.cookie, REFRESH_TOKEN_COOKIE_NAME);
  await logout(rawToken);
  clearRefreshCookie(res);
  res.status(204).send();
}

export async function me(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw AppError.unauthorized('Необхідно передати токен авторизації.');
  }
  const user = await getMe(req.user.id);
  res.json(user);
}
