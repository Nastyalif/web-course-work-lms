import type { CourseLanguage, CourseLevel, MaterialKind, Prisma } from '@prisma/client';
import { CourseStatus } from '@prisma/client';
import { AppError } from '../../shared/app-error.js';
import { buildPage, resolvePagination, type Page } from '../../shared/pagination.js';
import { prisma } from '../../shared/prisma.js';

export interface ListCoursesFilters {
  topicId?: string;
  level?: CourseLevel;
  language?: CourseLanguage;
  q?: string;
  page?: number;
  pageSize?: number;
}

export interface TeacherRef {
  id: string;
  fullName: string;
  email: string;
}

export interface TopicRef {
  id: string;
  name: string;
  slug: string;
}

export interface CourseSummary {
  id: string;
  title: string;
  description: string;
  level: CourseLevel;
  language: CourseLanguage;
  status: CourseStatus;
  teacher: TeacherRef;
  topics: TopicRef[];
}

export interface LessonSummary {
  id: string;
  title: string;
  position: number;
  isFree: boolean;
}

export interface CohortSummary {
  id: string;
  startsAt: Date;
  endsAt: Date;
  seatsTotal: number;
  seatsTaken: number;
}

export interface CourseDetail extends CourseSummary {
  sequentialAccess: boolean;
  lessons: LessonSummary[];
  cohorts: CohortSummary[];
}

export interface MaterialSummary {
  id: string;
  title: string;
  kind: string;
  value: string;
}

export interface LessonDetail {
  id: string;
  title: string;
  content: string;
  isFree: boolean;
  position: number;
  materials: MaterialSummary[];
}

const courseWithRelations = {
  teacher: true,
  topics: { include: { topic: true } },
} as const;

function toTeacherRef(teacher: { id: string; fullName: string; email: string }): TeacherRef {
  return { id: teacher.id, fullName: teacher.fullName, email: teacher.email };
}

function toTopicRefs(topics: { topic: TopicRef }[]): TopicRef[] {
  return topics.map((entry) => entry.topic);
}

function toCourseSummary(course: {
  id: string;
  title: string;
  description: string;
  level: CourseLevel;
  language: CourseLanguage;
  status: CourseStatus;
  teacher: { id: string; fullName: string; email: string };
  topics: { topic: TopicRef }[];
}): CourseSummary {
  return {
    id: course.id,
    title: course.title,
    description: course.description,
    level: course.level,
    language: course.language,
    status: course.status,
    teacher: toTeacherRef(course.teacher),
    topics: toTopicRefs(course.topics),
  };
}

export async function listCourses(filters: ListCoursesFilters): Promise<Page<CourseSummary>> {
  const { page, pageSize, skip, take } = resolvePagination(filters);

  const where: Prisma.CourseWhereInput = {
    status: CourseStatus.PUBLISHED,
    ...(filters.level ? { level: filters.level } : {}),
    ...(filters.language ? { language: filters.language } : {}),
    ...(filters.topicId ? { topics: { some: { topicId: filters.topicId } } } : {}),
    ...(filters.q ? { title: { contains: filters.q, mode: 'insensitive' } } : {}),
  };

  const [courses, total] = await Promise.all([
    prisma.course.findMany({
      where,
      include: courseWithRelations,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip,
      take,
    }),
    prisma.course.count({ where }),
  ]);

  return buildPage(courses.map(toCourseSummary), total, page, pageSize);
}

export async function getCourseById(id: string): Promise<CourseDetail> {
  const course = await prisma.course.findFirst({
    where: { id, status: CourseStatus.PUBLISHED },
    include: {
      ...courseWithRelations,
      lessons: { orderBy: { position: 'asc' } },
      cohorts: { orderBy: { startsAt: 'asc' } },
    },
  });

  if (!course) {
    throw AppError.notFound('Курс не знайдено або він недоступний.');
  }

  return toCourseDetail(course);
}

function toLessonDetail(lesson: {
  id: string;
  title: string;
  content: string;
  isFree: boolean;
  position: number;
  materials: { id: string; title: string; kind: MaterialKind; value: string }[];
}): LessonDetail {
  return {
    id: lesson.id,
    title: lesson.title,
    content: lesson.content,
    isFree: lesson.isFree,
    position: lesson.position,
    materials: lesson.materials.map((material) => ({
      id: material.id,
      title: material.title,
      kind: material.kind,
      value: material.value,
    })),
  };
}

function toCourseDetail(course: {
  id: string;
  title: string;
  description: string;
  level: CourseLevel;
  language: CourseLanguage;
  status: CourseStatus;
  sequentialAccess: boolean;
  teacher: { id: string; fullName: string; email: string };
  topics: { topic: TopicRef }[];
  lessons: { id: string; title: string; position: number; isFree: boolean }[];
  cohorts: { id: string; startsAt: Date; endsAt: Date; seatsTotal: number; seatsTaken: number }[];
}): CourseDetail {
  return {
    ...toCourseSummary(course),
    sequentialAccess: course.sequentialAccess,
    lessons: course.lessons.map((lesson) => ({
      id: lesson.id,
      title: lesson.title,
      position: lesson.position,
      isFree: lesson.isFree,
    })),
    cohorts: course.cohorts.map((cohort) => ({
      id: cohort.id,
      startsAt: cohort.startsAt,
      endsAt: cohort.endsAt,
      seatsTotal: cohort.seatsTotal,
      seatsTaken: cohort.seatsTaken,
    })),
  };
}

async function assertCourseOwnership(courseId: string, teacherId: string): Promise<{ id: string }> {
  const course = await prisma.course.findFirst({ where: { id: courseId, teacherId } });
  if (!course) {
    throw AppError.notFound('Курс не знайдено.');
  }
  return course;
}

async function assertLessonOwnership(
  lessonId: string,
  teacherId: string,
): Promise<{ id: string; courseId: string; position: number }> {
  const lesson = await prisma.lesson.findFirst({
    where: { id: lessonId, course: { teacherId } },
  });
  if (!lesson) {
    throw AppError.notFound('Урок не знайдено.');
  }
  return lesson;
}

export interface CreateCourseInput {
  teacherId: string;
  title: string;
  description: string;
  level: CourseLevel;
  language: CourseLanguage;
  topicIds?: string[];
}

export async function createCourse(input: CreateCourseInput): Promise<CourseDetail> {
  const course = await prisma.course.create({
    data: {
      title: input.title,
      description: input.description,
      level: input.level,
      language: input.language,
      status: CourseStatus.DRAFT,
      teacherId: input.teacherId,
      topics: input.topicIds
        ? { create: input.topicIds.map((topicId) => ({ topicId })) }
        : undefined,
    },
    include: { ...courseWithRelations, lessons: true, cohorts: true },
  });

  return toCourseDetail(course);
}

export interface UpdateCourseInput {
  title?: string;
  description?: string;
  level?: CourseLevel;
  language?: CourseLanguage;
  sequentialAccess?: boolean;
  topicIds?: string[];
}

export async function updateCourse(
  teacherId: string,
  courseId: string,
  input: UpdateCourseInput,
): Promise<CourseDetail> {
  await assertCourseOwnership(courseId, teacherId);

  const course = await prisma.$transaction(async (tx) => {
    if (input.topicIds) {
      await tx.courseTopic.deleteMany({ where: { courseId } });
    }
    return tx.course.update({
      where: { id: courseId },
      data: {
        title: input.title,
        description: input.description,
        level: input.level,
        language: input.language,
        sequentialAccess: input.sequentialAccess,
        topics: input.topicIds
          ? { create: input.topicIds.map((topicId) => ({ topicId })) }
          : undefined,
      },
      include: {
        ...courseWithRelations,
        lessons: { orderBy: { position: 'asc' } },
        cohorts: { orderBy: { startsAt: 'asc' } },
      },
    });
  });

  return toCourseDetail(course);
}

export async function listTeacherCourses(teacherId: string): Promise<CourseDetail[]> {
  const courses = await prisma.course.findMany({
    where: { teacherId },
    include: {
      ...courseWithRelations,
      lessons: { orderBy: { position: 'asc' } },
      cohorts: { orderBy: { startsAt: 'asc' } },
    },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
  });

  return courses.map(toCourseDetail);
}

export interface CreateLessonInput {
  title: string;
  content: string;
  isFree: boolean;
  position?: number;
}

export async function createLesson(
  teacherId: string,
  courseId: string,
  input: CreateLessonInput,
): Promise<LessonDetail> {
  await assertCourseOwnership(courseId, teacherId);

  const lesson = await prisma.$transaction(async (tx) => {
    const count = await tx.lesson.count({ where: { courseId } });
    const position =
      input.position && input.position >= 1 && input.position <= count + 1
        ? input.position
        : count + 1;

    if (position <= count) {
      const affected = await tx.lesson.findMany({
        where: { courseId, position: { gte: position } },
        orderBy: { position: 'desc' },
      });
      for (const affectedLesson of affected) {
        await tx.lesson.update({
          where: { id: affectedLesson.id },
          data: { position: affectedLesson.position + 1 },
        });
      }
    }

    return tx.lesson.create({
      data: {
        courseId,
        position,
        title: input.title,
        content: input.content,
        isFree: input.isFree,
      },
      include: { materials: true },
    });
  });

  return toLessonDetail(lesson);
}

export interface UpdateLessonInput {
  title?: string;
  content?: string;
  isFree?: boolean;
  position?: number;
}

export async function updateLesson(
  teacherId: string,
  lessonId: string,
  input: UpdateLessonInput,
): Promise<LessonDetail> {
  const existing = await assertLessonOwnership(lessonId, teacherId);

  const lesson = await prisma.$transaction(async (tx) => {
    let targetPosition = existing.position;

    if (input.position !== undefined && input.position !== existing.position) {
      const count = await tx.lesson.count({ where: { courseId: existing.courseId } });
      targetPosition = Math.min(Math.max(1, input.position), count);

      await tx.lesson.update({ where: { id: lessonId }, data: { position: -1 } });

      if (targetPosition > existing.position) {
        const affected = await tx.lesson.findMany({
          where: {
            courseId: existing.courseId,
            position: { gt: existing.position, lte: targetPosition },
          },
          orderBy: { position: 'asc' },
        });
        for (const affectedLesson of affected) {
          await tx.lesson.update({
            where: { id: affectedLesson.id },
            data: { position: affectedLesson.position - 1 },
          });
        }
      } else {
        const affected = await tx.lesson.findMany({
          where: {
            courseId: existing.courseId,
            position: { gte: targetPosition, lt: existing.position },
          },
          orderBy: { position: 'desc' },
        });
        for (const affectedLesson of affected) {
          await tx.lesson.update({
            where: { id: affectedLesson.id },
            data: { position: affectedLesson.position + 1 },
          });
        }
      }
    }

    return tx.lesson.update({
      where: { id: lessonId },
      data: {
        title: input.title,
        content: input.content,
        isFree: input.isFree,
        position: targetPosition,
      },
      include: { materials: true },
    });
  });

  return toLessonDetail(lesson);
}

export interface CreateMaterialInput {
  title: string;
  kind: MaterialKind;
  value: string;
}

export async function addMaterial(
  teacherId: string,
  lessonId: string,
  input: CreateMaterialInput,
): Promise<MaterialSummary> {
  await assertLessonOwnership(lessonId, teacherId);

  const material = await prisma.material.create({
    data: { lessonId, title: input.title, kind: input.kind, value: input.value },
  });

  return { id: material.id, title: material.title, kind: material.kind, value: material.value };
}

export async function getFreeLessonById(id: string): Promise<LessonDetail> {
  const lesson = await prisma.lesson.findUnique({
    where: { id },
    include: { materials: true },
  });

  if (!lesson || !lesson.isFree) {
    throw AppError.notFound('Урок не знайдено або він недоступний.');
  }

  return {
    id: lesson.id,
    title: lesson.title,
    content: lesson.content,
    isFree: lesson.isFree,
    position: lesson.position,
    materials: lesson.materials.map((material) => ({
      id: material.id,
      title: material.title,
      kind: material.kind,
      value: material.value,
    })),
  };
}
