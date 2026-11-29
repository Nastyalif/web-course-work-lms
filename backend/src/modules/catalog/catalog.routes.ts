import { Router } from 'express';
import { asyncHandler } from '../../http/async-handler.js';
import { getTopics } from './catalog.controller.js';

export const catalogRouter = Router();

catalogRouter.get('/', asyncHandler(getTopics));
