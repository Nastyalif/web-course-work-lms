import { randomUUID } from 'node:crypto';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { CourseLanguage, CourseLevel, CourseStatus, UserRole } from '@prisma/client';
import { createApp } from '../src/app.js';
import { prisma } from '../src/shared/prisma.js';
import { cleanCatalogTables } from './db-helpers.js';

const app = createApp();

describe('end-to-end: registration, enrollment and progress', () => {
  beforeEach(async () => {
    await cleanCatalogTables();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('lets a new student register, enroll and track progress', async () => {
    const teacher = await prisma.user.create({
      data: {
        email: `teacher-${randomUUID()}@example.test`,
        passwordHash: 'not-a-real-hash',
        fullName: 'Викладач Наскрізний',
        role: UserRole.TEACHER,
      },
    });
    const course = await prisma.course.create({
      data: {
        title: 'Наскрізний курс',
        description: 'Опис',
        level: CourseLevel.BEGINNER,
        language: CourseLanguage.UK,
        status: CourseStatus.PUBLISHED,
        teacherId: teacher.id,
      },
    });
    const lesson1 = await prisma.lesson.create({
      data: { courseId: course.id, position: 1, title: 'Урок 1', content: 'Зміст', isFree: true },
    });
    await prisma.lesson.create({
      data: { courseId: course.id, position: 2, title: 'Урок 2', content: 'Зміст', isFree: false },
    });
    const cohort = await prisma.cohort.create({
      data: {
        courseId: course.id,
        startsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        endsAt: new Date(Date.now() + 37 * 24 * 60 * 60 * 1000),
        seatsTotal: 5,
      },
    });

    const registerResponse = await request(app)
      .post('/api/auth/register')
      .send({
        email: `student-${randomUUID()}@example.test`,
        password: 'Demo12345!',
        fullName: 'Студент Наскрізний',
      });
    expect(registerResponse.status).toBe(201);
    const accessToken = registerResponse.body.accessToken as string;

    const enrollResponse = await request(app)
      .post(`/api/cohorts/${cohort.id}/enrollments`)
      .set('Authorization', `Bearer ${accessToken}`)
      .set('Idempotency-Key', randomUUID());
    expect(enrollResponse.status).toBe(201);
    const enrollmentId = enrollResponse.body.id as string;

    const completeResponse = await request(app)
      .put(`/api/enrollments/${enrollmentId}/lessons/${lesson1.id}/completion`)
      .set('Authorization', `Bearer ${accessToken}`);
    expect(completeResponse.status).toBe(200);
    expect(completeResponse.body.percent).toBe(50);

    const myEnrollmentsResponse = await request(app)
      .get('/api/me/enrollments')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(myEnrollmentsResponse.status).toBe(200);
    expect(myEnrollmentsResponse.body).toHaveLength(1);
    expect(myEnrollmentsResponse.body[0].progressPercent).toBe(50);
    expect(myEnrollmentsResponse.body[0].id).toBe(enrollmentId);
  });
});
