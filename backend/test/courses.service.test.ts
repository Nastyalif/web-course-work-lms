import { randomUUID } from 'node:crypto';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { CourseLanguage, CourseLevel, CourseStatus, UserRole } from '@prisma/client';
import { AppError } from '../src/shared/app-error.js';
import { prisma } from '../src/shared/prisma.js';
import {
  getCourseById,
  getFreeLessonById,
  listCourses,
} from '../src/modules/courses/courses.service.js';
import { cleanCatalogTables } from './db-helpers.js';

async function createTeacher(): Promise<{ id: string }> {
  return prisma.user.create({
    data: {
      email: `teacher-${randomUUID()}@example.test`,
      passwordHash: 'not-a-real-hash',
      fullName: 'Викладач Тестовий',
      role: UserRole.TEACHER,
    },
  });
}

async function createTopic(name: string): Promise<{ id: string }> {
  return prisma.topic.create({ data: { name, slug: randomUUID() } });
}

describe('courses.service', () => {
  beforeEach(async () => {
    await cleanCatalogTables();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('filters the catalog by level, language and topic', async () => {
    const teacher = await createTeacher();
    const webTopic = await createTopic('Веб-розробка');
    const dataTopic = await createTopic('Бази даних');

    await prisma.course.create({
      data: {
        title: 'Основи JavaScript',
        description: 'Опис курсу',
        level: CourseLevel.BEGINNER,
        language: CourseLanguage.UK,
        status: CourseStatus.PUBLISHED,
        teacherId: teacher.id,
        topics: { create: [{ topicId: webTopic.id }] },
      },
    });
    await prisma.course.create({
      data: {
        title: 'Advanced SQL',
        description: 'Опис курсу',
        level: CourseLevel.ADVANCED,
        language: CourseLanguage.EN,
        status: CourseStatus.PUBLISHED,
        teacherId: teacher.id,
        topics: { create: [{ topicId: dataTopic.id }] },
      },
    });
    await prisma.course.create({
      data: {
        title: 'Чернетка курсу',
        description: 'Опис курсу',
        level: CourseLevel.BEGINNER,
        language: CourseLanguage.UK,
        status: CourseStatus.DRAFT,
        teacherId: teacher.id,
      },
    });

    const byLevel = await listCourses({ level: CourseLevel.BEGINNER });
    expect(byLevel.items.map((item) => item.title)).toEqual(['Основи JavaScript']);

    const byLanguage = await listCourses({ language: CourseLanguage.EN });
    expect(byLanguage.items.map((item) => item.title)).toEqual(['Advanced SQL']);

    const byTopic = await listCourses({ topicId: dataTopic.id });
    expect(byTopic.items.map((item) => item.title)).toEqual(['Advanced SQL']);

    const byQuery = await listCourses({ q: 'script' });
    expect(byQuery.items.map((item) => item.title)).toEqual(['Основи JavaScript']);

    const all = await listCourses({});
    expect(all.total).toBe(2);
  });

  it('paginates results and only returns published courses', async () => {
    const teacher = await createTeacher();

    for (let i = 0; i < 3; i += 1) {
      await prisma.course.create({
        data: {
          title: `Курс ${i}`,
          description: 'Опис',
          level: CourseLevel.BEGINNER,
          language: CourseLanguage.UK,
          status: CourseStatus.PUBLISHED,
          teacherId: teacher.id,
        },
      });
    }

    const firstPage = await listCourses({ page: 1, pageSize: 2 });
    expect(firstPage.items).toHaveLength(2);
    expect(firstPage.total).toBe(3);
    expect(firstPage.totalPages).toBe(2);

    const secondPage = await listCourses({ page: 2, pageSize: 2 });
    expect(secondPage.items).toHaveLength(1);
  });

  it('returns not-found for a draft course', async () => {
    const teacher = await createTeacher();
    const course = await prisma.course.create({
      data: {
        title: 'Чернетка',
        description: 'Опис',
        level: CourseLevel.BEGINNER,
        language: CourseLanguage.UK,
        status: CourseStatus.DRAFT,
        teacherId: teacher.id,
      },
    });

    await expect(getCourseById(course.id)).rejects.toBeInstanceOf(AppError);
  });

  it('returns a free lesson but not-found for a paid one', async () => {
    const teacher = await createTeacher();
    const course = await prisma.course.create({
      data: {
        title: 'Курс з уроками',
        description: 'Опис',
        level: CourseLevel.BEGINNER,
        language: CourseLanguage.UK,
        status: CourseStatus.PUBLISHED,
        teacherId: teacher.id,
      },
    });
    const freeLesson = await prisma.lesson.create({
      data: {
        courseId: course.id,
        position: 1,
        title: 'Вступ',
        content: 'Зміст',
        isFree: true,
      },
    });
    const paidLesson = await prisma.lesson.create({
      data: {
        courseId: course.id,
        position: 2,
        title: 'Платний урок',
        content: 'Зміст',
        isFree: false,
      },
    });

    const lessonDetail = await getFreeLessonById(freeLesson.id);
    expect(lessonDetail.title).toBe('Вступ');

    await expect(getFreeLessonById(paidLesson.id)).rejects.toBeInstanceOf(AppError);
  });
});
