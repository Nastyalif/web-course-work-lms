import type { CourseLanguage, CourseLevel, Prisma } from '@prisma/client';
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
