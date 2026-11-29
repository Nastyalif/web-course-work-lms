import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { asyncHandler } from '../../http/async-handler.js';
import { authenticate } from '../../http/auth.middleware.js';
import { validate } from '../../http/validate.js';
import { AppError } from '../../shared/app-error.js';
import { loginHandler, logoutHandler, me, refresh, register } from './auth.controller.js';

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  fullName: z.string().min(1),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, _res, next) => {
    next(AppError.tooManyRequests('Забагато спроб. Спробуйте пізніше.'));
  },
});

export const authRouter = Router();

authRouter.use(authRateLimit);

authRouter.post('/register', validate(registerSchema, 'body'), asyncHandler(register));
authRouter.post('/login', validate(loginSchema, 'body'), asyncHandler(loginHandler));
authRouter.post('/refresh', asyncHandler(refresh));
authRouter.post('/logout', asyncHandler(logoutHandler));
authRouter.get('/me', authenticate, asyncHandler(me));
