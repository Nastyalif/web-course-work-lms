import { randomUUID } from 'node:crypto';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { CourseLanguage, CourseLevel, CourseStatus, MaterialKind, UserRole } from '@prisma/client';
import { AppError } from '../src/shared/app-error.js';
import { prisma } from '../src/shared/prisma.js';
import {
  addMaterial,
  createCourse,
  createLesson,
  updateCourse,
  updateLesson,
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

describe('courses.service ownership', () => {
  beforeEach(async () => {
    await cleanCatalogTables();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('gives not-found when a teacher edits a course they do not own', async () => {
    const owner = await createTeacher();
    const stranger = await createTeacher();

    const course = await createCourse({
      teacherId: owner.id,
      title: 'Курс власника',
      description: 'Опис',
      level: CourseLevel.BEGINNER,
      language: CourseLanguage.UK,
    });

    await expect(updateCourse(stranger.id, course.id, { title: 'Злом' })).rejects.toBeInstanceOf(
      AppError,
    );
  });

  it('gives not-found when a teacher adds a lesson to a course they do not own', async () => {
    const owner = await createTeacher();
    const stranger = await createTeacher();

    const course = await createCourse({
      teacherId: owner.id,
      title: 'Курс власника',
      description: 'Опис',
      level: CourseLevel.BEGINNER,
      language: CourseLanguage.UK,
    });

    await expect(
      createLesson(stranger.id, course.id, {
        title: 'Чужий урок',
        content: 'Зміст',
        isFree: false,
      }),
    ).rejects.toBeInstanceOf(AppError);
  });

  it('gives not-found when a teacher edits or adds material to a lesson they do not own', async () => {
    const owner = await createTeacher();
    const stranger = await createTeacher();

    const course = await createCourse({
      teacherId: owner.id,
      title: 'Курс власника',
      description: 'Опис',
      level: CourseLevel.BEGINNER,
      language: CourseLanguage.UK,
    });
    const lesson = await createLesson(owner.id, course.id, {
      title: 'Урок власника',
      content: 'Зміст',
      isFree: false,
    });

    await expect(updateLesson(stranger.id, lesson.id, { title: 'Злом' })).rejects.toBeInstanceOf(
      AppError,
    );
    await expect(
      addMaterial(stranger.id, lesson.id, {
        title: 'Злом',
        kind: MaterialKind.LINK,
        value: 'https://example.test',
      }),
    ).rejects.toBeInstanceOf(AppError);
  });

  it('reorders lessons correctly when moving a lesson earlier', async () => {
    const owner = await createTeacher();
    const course = await createCourse({
      teacherId: owner.id,
      title: 'Курс з уроками',
      description: 'Опис',
      level: CourseLevel.BEGINNER,
      language: CourseLanguage.UK,
    });

    const first = await createLesson(owner.id, course.id, {
      title: 'Урок 1',
      content: 'Зміст',
      isFree: true,
    });
    const second = await createLesson(owner.id, course.id, {
      title: 'Урок 2',
      content: 'Зміст',
      isFree: false,
    });
    const third = await createLesson(owner.id, course.id, {
      title: 'Урок 3',
      content: 'Зміст',
      isFree: false,
    });

    await updateLesson(owner.id, third.id, { position: 1 });

    const lessons = await prisma.lesson.findMany({
      where: { courseId: course.id },
      orderBy: { position: 'asc' },
    });

    expect(lessons.map((lesson) => lesson.id)).toEqual([third.id, first.id, second.id]);
    expect(lessons.map((lesson) => lesson.position)).toEqual([1, 2, 3]);
  });

  it('publishes a draft course only through status DRAFT by default on creation', async () => {
    const owner = await createTeacher();
    const course = await createCourse({
      teacherId: owner.id,
      title: 'Новий курс',
      description: 'Опис',
      level: CourseLevel.BEGINNER,
      language: CourseLanguage.UK,
    });

    expect(course.status).toBe(CourseStatus.DRAFT);
  });
});
