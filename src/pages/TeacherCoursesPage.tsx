import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AsyncState } from '../components/AsyncState/AsyncState';
import { ApiError } from '../api/client';
import { useCreateCourse, useTeacherCourses } from '../features/teacher/api';
import type { components } from '../api/schema';
import './TeacherCoursesPage.scss';

type CourseLevel = components['schemas']['CourseLevel'];
type CourseLanguage = components['schemas']['CourseLanguage'];

const STATUS_LABELS: Record<string, string> = {
  DRAFT: 'Чернетка',
  PUBLISHED: 'Опубліковано',
};

export function TeacherCoursesPage() {
  const coursesQuery = useTeacherCourses();
  const createCourse = useCreateCourse();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [level, setLevel] = useState<CourseLevel>('BEGINNER');
  const [language, setLanguage] = useState<CourseLanguage>('UK');
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    setError(null);
    createCourse.mutate(
      { title, description, level, language },
      {
        onSuccess: () => {
          setTitle('');
          setDescription('');
        },
        onError: (submitError) => {
          setError(
            submitError instanceof ApiError ? submitError.problem.title : 'Сталася помилка.',
          );
        },
      },
    );
  }

  return (
    <section className="teacher-courses">
      <h1>Мої курси</h1>

      <AsyncState
        isLoading={coursesQuery.isLoading}
        isError={coursesQuery.isError}
        error={coursesQuery.error}
        isEmpty={coursesQuery.data?.length === 0}
        onRetry={() => coursesQuery.refetch()}
      >
        <ul className="teacher-courses__list">
          {coursesQuery.data?.map((course) => (
            <li key={course.id} className="teacher-courses__item">
              <Link to={`/teacher/courses/${course.id}`} className="teacher-courses__link">
                {course.title}
              </Link>
              <p className="teacher-courses__meta">
                {STATUS_LABELS[course.status] ?? course.status}
              </p>
            </li>
          ))}
        </ul>
      </AsyncState>

      <h2>Новий курс</h2>
      <form className="teacher-courses__form" onSubmit={handleSubmit}>
        <div className="teacher-courses__field">
          <label htmlFor="new-course-title">Назва</label>
          <input
            id="new-course-title"
            required
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
        </div>
        <div className="teacher-courses__field">
          <label htmlFor="new-course-description">Опис</label>
          <textarea
            id="new-course-description"
            required
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </div>
        <div className="teacher-courses__field">
          <label htmlFor="new-course-level">Рівень</label>
          <select
            id="new-course-level"
            value={level}
            onChange={(event) => setLevel(event.target.value as CourseLevel)}
          >
            <option value="BEGINNER">Початковий</option>
            <option value="INTERMEDIATE">Середній</option>
            <option value="ADVANCED">Просунутий</option>
          </select>
        </div>
        <div className="teacher-courses__field">
          <label htmlFor="new-course-language">Мова</label>
          <select
            id="new-course-language"
            value={language}
            onChange={(event) => setLanguage(event.target.value as CourseLanguage)}
          >
            <option value="UK">Українська</option>
            <option value="EN">Англійська</option>
            <option value="PL">Польська</option>
          </select>
        </div>
        {error && <p className="teacher-courses__error">{error}</p>}
        <button type="submit" disabled={createCourse.isPending}>
          Створити курс
        </button>
      </form>
    </section>
  );
}
