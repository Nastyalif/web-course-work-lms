import { randomUUID } from 'node:crypto';
import argon2 from 'argon2';
import { fakerUK } from '@faker-js/faker';
import {
  PrismaClient,
  UserRole,
  CourseLevel,
  CourseLanguage,
  CourseStatus,
  EnrollmentStatus,
} from '@prisma/client';

const prisma = new PrismaClient();

const TOPIC_NAMES = [
  'Веб-розробка',
  'Бази даних',
  'Дизайн інтерфейсів',
  'Мобільна розробка',
  'Аналіз даних',
  'Кібербезпека',
  'DevOps',
  'Штучний інтелект',
  'Управління проєктами',
  'Маркетинг',
  'Тестування програмного забезпечення',
  'Хмарні технології',
];

const COURSE_TITLES = [
  'Основи JavaScript',
  'Вступ до баз даних',
  'React для початківців',
  'Python з нуля',
  'Основи UX/UI дизайну',
  'Вступ до аналізу даних',
  'Кібербезпека для розробників',
  'DevOps практики для команд',
  'Основи машинного навчання',
  'Управління проєктами на практиці',
  'Інтернет-маркетинг з нуля',
  'Тестування програмного забезпечення',
  'Java для початківців',
  'SQL для аналітиків',
  'Docker та контейнеризація',
  'Основи Linux',
  'Алгоритми та структури даних',
  'TypeScript у великих проєктах',
  'Мобільна розробка на Flutter',
  'Хмарні технології AWS',
  'Figma для дизайнерів',
  'Node.js для бекенду',
  'Git та командна робота',
  'Основи мережевих технологій',
  'Штучний інтелект у бізнесі',
  'Критичне й аналітичне мислення',
  'Фронтенд-розробка з React',
  'Бекенд-розробка на Node.js',
  'Кризовий менеджмент у проєктах',
  'Контент-маркетинг для початківців',
  'Основи HTML та CSS',
  'Vue.js на практиці',
  'Основи кіберзахисту',
  'Аналітика продукту',
  'Дизайн мобільних застосунків',
  'Основи DevOps та CI/CD',
  'Бази даних PostgreSQL',
  'Розробка REST API',
  'Основи Scrum та Agile',
  'Графічний дизайн для початківців',
];

const LESSON_PHRASES = [
  'Вступ до курсу',
  'Огляд основних понять',
  'Налаштування робочого середовища',
  'Перші практичні кроки',
  'Поглиблення основної теми',
  'Розбір типових помилок',
  'Практичне заняття',
  'Самостійна робота',
  'Огляд інструментів',
  'Розширені можливості',
  'Командна робота над задачею',
  'Підсумки модуля',
  'Домашнє завдання',
  'Питання та відповіді',
  'Кейс із практики',
  'Фінальний проєкт',
];

const TEACHER_BIO_TEMPLATES = [
  'Практикуючий фахівець і викладач з багаторічним досвідом у галузі.',
  'Поєднує викладання з реальними проєктами, щоб ділитися актуальними практиками.',
  'Спеціалізується на практичному навчанні: багато вправ і реальних кейсів.',
  'Автор кількох курсів, орієнтованих на швидкий вихід студентів у професію.',
  'Вважає, що найкраще навчання відбувається через практику та зворотний звʼязок.',
  'Має досвід роботи в командах і допомагає студентам підготуватися до реальних задач.',
];

const COURSE_GOAL_PHRASES = [
  'отримати практичні навички роботи з сучасними інструментами',
  'побудувати свій перший проєкт від початку до кінця',
  'зрозуміти ключові концепції теми та застосувати їх на практиці',
  'підготуватися до першої роботи в галузі',
  'поглибити вже наявні знання та перейти на новий рівень',
  'освоїти практичний інструментарій, який використовують у реальних командах',
];

const COURSE_DETAIL_PHRASES = [
  'Курс поєднує теоретичні уроки з практичними завданнями після кожної теми.',
  'У курсі багато прикладів із реальних проєктів і типових робочих ситуацій.',
  'Кожен модуль завершується домашнім завданням із перевіркою викладача.',
  'Матеріали курсу регулярно оновлюються відповідно до поточних вимог ринку.',
  'Навчання побудоване так, щоб кожен наступний урок спирався на попередній.',
];

const LESSON_CONTENT_DETAILS = [
  'Матеріал містить пояснення теорії, розбір прикладів і завдання для самостійної роботи.',
  'У цьому уроці наведені покрокові приклади та типові помилки, яких варто уникати.',
  'Урок супроводжується практичною вправою, яку варто виконати до наступного заняття.',
  'Тут розглядаються ключові поняття теми разом із практичними порадами від викладача.',
];

const TEACHER_COUNT = 8;
const STUDENT_COUNT = 200;
const COURSE_COUNT = 40;
const LESSON_COUNT = 500;
const COHORT_COUNT = 80;
const ENROLLMENT_COUNT = 800;
const ENROLLMENTS_PER_COHORT = ENROLLMENT_COUNT / COHORT_COUNT;
const FULL_COHORT_INDICES = [4, 14, 24];
const LAST_SEAT_COHORT_INDEX = 70;

interface SeedUser {
  id: string;
  email: string;
  passwordHash: string;
  fullName: string;
  role: UserRole;
  bio: string | null;
}

interface SeedCourse {
  id: string;
  title: string;
  description: string;
  level: CourseLevel;
  language: CourseLanguage;
  status: CourseStatus;
  sequentialAccess: boolean;
  teacherId: string;
}

interface SeedLesson {
  id: string;
  courseId: string;
  position: number;
  title: string;
  content: string;
  isFree: boolean;
}

interface SeedCohort {
  id: string;
  courseId: string;
  startsAt: Date;
  endsAt: Date;
  seatsTotal: number;
}

interface SeedEnrollment {
  id: string;
  userId: string;
  cohortId: string;
  status: EnrollmentStatus;
  enrolledAt: Date;
}

async function cleanDatabase(): Promise<void> {
  await prisma.submission.deleteMany();
  await prisma.lessonProgress.deleteMany();
  await prisma.idempotencyKey.deleteMany();
  await prisma.refreshToken.deleteMany();
  await prisma.enrollment.deleteMany();
  await prisma.cohort.deleteMany();
  await prisma.material.deleteMany();
  await prisma.lesson.deleteMany();
  await prisma.courseTopic.deleteMany();
  await prisma.course.deleteMany();
  await prisma.topic.deleteMany();
  await prisma.user.deleteMany();
}

function slugify(name: string): string {
  const map: Record<string, string> = {
    а: 'a',
    б: 'b',
    в: 'v',
    г: 'h',
    д: 'd',
    е: 'e',
    є: 'ie',
    ж: 'zh',
    з: 'z',
    и: 'y',
    і: 'i',
    ї: 'i',
    й: 'i',
    к: 'k',
    л: 'l',
    м: 'm',
    н: 'n',
    о: 'o',
    п: 'p',
    р: 'r',
    с: 's',
    т: 't',
    у: 'u',
    ф: 'f',
    х: 'kh',
    ц: 'ts',
    ч: 'ch',
    ш: 'sh',
    щ: 'shch',
    ю: 'iu',
    я: 'ia',
    ь: '',
    "'": '',
  };
  return name
    .toLowerCase()
    .split('')
    .map((char) => (char === ' ' || char === '-' ? '-' : (map[char] ?? char)))
    .join('')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

async function buildUsers(): Promise<SeedUser[]> {
  const passwordHash = await argon2.hash('Demo12345!');
  const users: SeedUser[] = [];

  users.push({
    id: randomUUID(),
    email: 'admin@lms.test',
    passwordHash,
    fullName: fakerUK.person.fullName(),
    role: UserRole.ADMIN,
    bio: null,
  });

  for (let i = 0; i < TEACHER_COUNT; i += 1) {
    users.push({
      id: randomUUID(),
      email: i === 0 ? 'teacher@lms.test' : `teacher${i + 1}@lms.test`,
      passwordHash,
      fullName: fakerUK.person.fullName(),
      role: UserRole.TEACHER,
      bio: fakerUK.helpers.arrayElement(TEACHER_BIO_TEMPLATES),
    });
  }

  for (let i = 0; i < STUDENT_COUNT; i += 1) {
    users.push({
      id: randomUUID(),
      email: i === 0 ? 'student@lms.test' : `student${i + 1}@lms.test`,
      passwordHash,
      fullName: fakerUK.person.fullName(),
      role: UserRole.STUDENT,
      bio: null,
    });
  }

  await prisma.user.createMany({ data: users });
  return users;
}

async function buildTopics(): Promise<{ id: string; name: string }[]> {
  const topics = TOPIC_NAMES.map((name) => ({
    id: randomUUID(),
    name,
    slug: slugify(name),
  }));
  await prisma.topic.createMany({ data: topics });
  return topics;
}

async function buildCourses(teachers: SeedUser[]): Promise<SeedCourse[]> {
  const levels = [CourseLevel.BEGINNER, CourseLevel.INTERMEDIATE, CourseLevel.ADVANCED];

  const courses: SeedCourse[] = COURSE_TITLES.map((title, index) => {
    const teacher = teachers[index % teachers.length];
    if (!teacher) {
      throw new Error('no teacher available for course assignment');
    }
    const goal = fakerUK.helpers.arrayElement(COURSE_GOAL_PHRASES);
    const detail = fakerUK.helpers.arrayElement(COURSE_DETAIL_PHRASES);
    return {
      id: randomUUID(),
      title,
      description: `Курс «${title}» допоможе ${goal}. ${detail}`,
      level: levels[index % levels.length] ?? CourseLevel.BEGINNER,
      language:
        index % 10 === 7
          ? CourseLanguage.PL
          : index % 10 === 3
            ? CourseLanguage.EN
            : CourseLanguage.UK,
      status: index % 4 === 0 ? CourseStatus.DRAFT : CourseStatus.PUBLISHED,
      sequentialAccess: index % 3 === 0,
      teacherId: teacher.id,
    };
  });

  await prisma.course.createMany({ data: courses });
  return courses;
}

async function buildCourseTopics(
  courses: SeedCourse[],
  topics: { id: string; name: string }[],
): Promise<void> {
  const rows: { courseId: string; topicId: string }[] = [];
  courses.forEach((course, index) => {
    const primaryTopic = topics[index % topics.length];
    const secondaryTopic = topics[(index * 3 + 1) % topics.length];
    if (!primaryTopic) {
      throw new Error('no topic available');
    }
    rows.push({ courseId: course.id, topicId: primaryTopic.id });
    if (secondaryTopic && secondaryTopic.id !== primaryTopic.id) {
      rows.push({ courseId: course.id, topicId: secondaryTopic.id });
    }
  });
  await prisma.courseTopic.createMany({ data: rows });
}

function buildLessonCountsPerCourse(): number[] {
  const base = Math.floor(LESSON_COUNT / COURSE_COUNT);
  const remainder = LESSON_COUNT - base * COURSE_COUNT;
  return Array.from({ length: COURSE_COUNT }, (_, index) => (index < remainder ? base + 1 : base));
}

async function buildLessons(courses: SeedCourse[]): Promise<SeedLesson[]> {
  const lessonCounts = buildLessonCountsPerCourse();
  const lessons: SeedLesson[] = [];

  courses.forEach((course, courseIndex) => {
    const count = lessonCounts[courseIndex] ?? 0;
    for (let position = 1; position <= count; position += 1) {
      const phrase = LESSON_PHRASES[(position - 1) % LESSON_PHRASES.length];
      const detail = fakerUK.helpers.arrayElement(LESSON_CONTENT_DETAILS);
      lessons.push({
        id: randomUUID(),
        courseId: course.id,
        position,
        title: `Урок ${position}: ${phrase}`,
        content: `Цей урок присвячено темі «${phrase}» в межах курсу «${course.title}». ${detail}`,
        isFree: position === 1,
      });
    }
  });

  await prisma.lesson.createMany({ data: lessons });
  return lessons;
}

async function buildCohorts(courses: SeedCourse[]): Promise<SeedCohort[]> {
  const now = new Date();
  const cohorts: SeedCohort[] = [];
  const enrollableCourses = courses.filter((course) => course.status === CourseStatus.PUBLISHED);

  for (let index = 0; index < COHORT_COUNT; index += 1) {
    const course = enrollableCourses[index % enrollableCourses.length];
    if (!course) {
      throw new Error('no course available for cohort assignment');
    }
    const startsAt = new Date(now.getTime() + (index - 40) * 3 * 24 * 60 * 60 * 1000);
    const endsAt = new Date(startsAt.getTime() + 60 * 24 * 60 * 60 * 1000);

    let seatsTotal = 15 + (index % 16);
    if (FULL_COHORT_INDICES.includes(index)) {
      seatsTotal = ENROLLMENTS_PER_COHORT;
    }
    if (index === LAST_SEAT_COHORT_INDEX) {
      seatsTotal = ENROLLMENTS_PER_COHORT + 1;
    }

    cohorts.push({
      id: randomUUID(),
      courseId: course.id,
      startsAt,
      endsAt,
      seatsTotal,
    });
  }

  return cohorts;
}

function pickDistinctStudents(students: SeedUser[], count: number, offset: number): SeedUser[] {
  const result: SeedUser[] = [];
  for (let i = 0; i < count; i += 1) {
    const student = students[(offset + i * 7) % students.length];
    if (student && !result.includes(student)) {
      result.push(student);
    }
  }
  let fillIndex = 0;
  while (result.length < count && fillIndex < students.length) {
    const candidate = students[fillIndex];
    fillIndex += 1;
    if (candidate && !result.includes(candidate)) {
      result.push(candidate);
    }
  }
  return result;
}

async function buildEnrollments(
  cohorts: SeedCohort[],
  students: SeedUser[],
): Promise<{ enrollments: SeedEnrollment[]; seatsTakenByCohort: Map<string, number> }> {
  const now = new Date();
  const statuses = [EnrollmentStatus.ACTIVE, EnrollmentStatus.COMPLETED, EnrollmentStatus.ACTIVE];
  const enrollments: SeedEnrollment[] = [];
  const seatsTakenByCohort = new Map<string, number>();

  cohorts.forEach((cohort, cohortIndex) => {
    const chosenStudents = pickDistinctStudents(students, ENROLLMENTS_PER_COHORT, cohortIndex * 11);
    chosenStudents.forEach((student, studentIndex) => {
      const daysAgo = ((studentIndex * 7 + cohortIndex * 3) % 90) + 1;
      const enrolledAt = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);
      const statusPool =
        studentIndex % 20 === 0
          ? [EnrollmentStatus.CANCELLED]
          : studentIndex % 5 === 0
            ? [EnrollmentStatus.COMPLETED]
            : statuses;
      enrollments.push({
        id: randomUUID(),
        userId: student.id,
        cohortId: cohort.id,
        status: statusPool[studentIndex % statusPool.length] ?? EnrollmentStatus.ACTIVE,
        enrolledAt,
      });
    });
    seatsTakenByCohort.set(cohort.id, chosenStudents.length);
  });

  await prisma.enrollment.createMany({ data: enrollments });
  return { enrollments, seatsTakenByCohort };
}

async function applySeatsTaken(
  cohorts: SeedCohort[],
  seatsTakenByCohort: Map<string, number>,
): Promise<void> {
  await Promise.all(
    cohorts.map((cohort) =>
      prisma.cohort.update({
        where: { id: cohort.id },
        data: { seatsTaken: seatsTakenByCohort.get(cohort.id) ?? 0 },
      }),
    ),
  );
}

async function insertCohorts(cohorts: SeedCohort[]): Promise<void> {
  await prisma.cohort.createMany({
    data: cohorts.map((cohort) => ({ ...cohort, seatsTaken: 0 })),
  });
}

async function buildLessonProgressAndSubmissions(
  enrollments: SeedEnrollment[],
  cohorts: SeedCohort[],
  lessons: SeedLesson[],
): Promise<void> {
  const now = new Date();
  const cohortById = new Map(cohorts.map((cohort) => [cohort.id, cohort]));
  const lessonsByCourse = new Map<string, SeedLesson[]>();
  lessons.forEach((lesson) => {
    const list = lessonsByCourse.get(lesson.courseId) ?? [];
    list.push(lesson);
    lessonsByCourse.set(lesson.courseId, list);
  });
  lessonsByCourse.forEach((list) => list.sort((a, b) => a.position - b.position));

  const progressRows: { enrollmentId: string; lessonId: string; completedAt: Date }[] = [];
  const submissionRows: {
    enrollmentId: string;
    lessonId: string;
    fileName: string;
    mimeType: string;
    content: Buffer<ArrayBuffer>;
    submittedAt: Date;
    grade: number | null;
    comment: string | null;
    gradedAt: Date | null;
  }[] = [];

  enrollments.forEach((enrollment, enrollmentIndex) => {
    const cohort = cohortById.get(enrollment.cohortId);
    if (!cohort) {
      return;
    }
    const courseLessons = lessonsByCourse.get(cohort.courseId) ?? [];
    if (courseLessons.length === 0) {
      return;
    }

    const completedCount = (enrollmentIndex % courseLessons.length) + 1;
    const windowMs = Math.max(now.getTime() - enrollment.enrolledAt.getTime(), 1);

    for (let i = 0; i < completedCount; i += 1) {
      const lesson = courseLessons[i];
      if (!lesson) {
        continue;
      }
      const completedAt = new Date(
        enrollment.enrolledAt.getTime() + (windowMs * (i + 1)) / (completedCount + 1),
      );
      progressRows.push({ enrollmentId: enrollment.id, lessonId: lesson.id, completedAt });

      if (i < 3) {
        const isGraded = (enrollmentIndex + i) % 5 < 3;
        submissionRows.push({
          enrollmentId: enrollment.id,
          lessonId: lesson.id,
          fileName: 'homework.txt',
          mimeType: 'text/plain',
          content: Buffer.from(
            `Домашнє завдання студента до уроку ${lesson.position}`,
            'utf-8',
          ) as Buffer<ArrayBuffer>,
          submittedAt: completedAt,
          grade: isGraded ? 60 + ((enrollmentIndex + i) % 41) : null,
          comment: isGraded ? 'Гарна робота, продовжуйте в тому ж дусі.' : null,
          gradedAt: isGraded ? new Date(completedAt.getTime() + 2 * 24 * 60 * 60 * 1000) : null,
        });
      }
    }
  });

  await prisma.lessonProgress.createMany({ data: progressRows });
  await prisma.submission.createMany({ data: submissionRows });
}

async function main(): Promise<void> {
  fakerUK.seed(2026);
  await cleanDatabase();

  const users = await buildUsers();
  const teachers = users.filter((user) => user.role === UserRole.TEACHER);
  const students = users.filter((user) => user.role === UserRole.STUDENT);

  const topics = await buildTopics();
  const courses = await buildCourses(teachers);
  await buildCourseTopics(courses, topics);
  const lessons = await buildLessons(courses);

  const cohorts = await buildCohorts(courses);
  await insertCohorts(cohorts);
  const { enrollments, seatsTakenByCohort } = await buildEnrollments(cohorts, students);
  await applySeatsTaken(cohorts, seatsTakenByCohort);

  await buildLessonProgressAndSubmissions(enrollments, cohorts, lessons);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
