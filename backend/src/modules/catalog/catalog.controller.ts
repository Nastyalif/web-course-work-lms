import type { Request, Response } from 'express';
import { listTopics } from './catalog.service.js';

export async function getTopics(_req: Request, res: Response): Promise<void> {
  const topics = await listTopics();
  res.json(topics);
}
