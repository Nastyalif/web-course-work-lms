import { prisma } from '../../shared/prisma.js';

export interface TopicSummary {
  id: string;
  name: string;
  slug: string;
}

export async function listTopics(): Promise<TopicSummary[]> {
  const topics = await prisma.topic.findMany({ orderBy: { name: 'asc' } });
  return topics.map((topic) => ({ id: topic.id, name: topic.name, slug: topic.slug }));
}
