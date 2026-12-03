import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AsyncState } from '../components/AsyncState/AsyncState';
import { ApiError } from '../api/client';
import {
  useCreateCohort,
  useCreateLesson,
  useTeacherCourses,
  useUpdateCourse,
} from '../features/teacher/api';
import './TeacherCourseDetailPage.scss';

export function TeacherCourseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const coursesQuery = useTeacherCourses();
  const course = coursesQuery.data?.find((entry) => entry.id === id);

  const updateCourse = useUpdateCourse(id ?? '');
  const createLesson = useCreateLesson(id ?? '');
  const createCohort = useCreateCohort(id ?? '');

  const [sequentialAccess, setSequentialAccess] = useState(false);
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonContent, setLessonContent] = useState('');
  const [lessonIsFree, setLessonIsFree] = useState(false);
  const [cohortStartsAt, setCohortStartsAt] = useState('');
  const [cohortEndsAt, setCohortEndsAt] = useState('');
  const [cohortSeats, setCohortSeats] = useState(20);
  const [error, setError] = useState<string | null>(null);

  function handleToggleSequential(): void {
    const next = !sequentialAccess;
    setSequentialAccess(next);
    updateCourse.mutate({ sequentialAccess: next });
  }

  function handleAddLesson(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    setError(null);
    createLesson.mutate(
      { title: lessonTitle, content: lessonContent, isFree: lessonIsFree },
      {
        onSuccess: () => {
          setLessonTitle('');
          setLessonContent('');
          setLessonIsFree(false);
        },
        onError: (submitError) => {
          setError(
            submitError instanceof ApiError ? submitError.problem.title : 'Сталася помилка.',
          );
        },
      },
    );
  }

  function handleAddCohort(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    setError(null);
    createCohort.mutate(
      {
        startsAt: new Date(cohortStartsAt).toISOString(),
        endsAt: new Date(cohortEndsAt).toISOString(),
        seatsTotal: cohortSeats,
      },
      {
        onSuccess: () => {
          setCohortStartsAt('');
          setCohortEndsAt('');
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
    <AsyncState
      isLoading={coursesQuery.isLoading}
      isError={coursesQuery.isError}
      error={coursesQuery.error}
      onRetry={() => coursesQuery.refetch()}
    >
      {course && (
        <section className="teacher-course">
          <h1>{course.title}</h1>
          <label className="teacher-course__checkbox">
            <input
              type="checkbox"
              checked={course.sequentialAccess}
              onChange={handleToggleSequential}
            />
            Послідовний доступ до уроків
          </label>

          {error && <p className="teacher-course__error">{error}</p>}

          <h2>Уроки</h2>
          <ol className="teacher-course__lessons">
            {course.lessons.map((lesson) => (
              <li key={lesson.id}>
                {lesson.title} {lesson.isFree && <span>(безкоштовно)</span>}
              </li>
            ))}
          </ol>
          <form className="teacher-course__form" onSubmit={handleAddLesson}>
            <h3>Додати урок</h3>
            <div className="teacher-course__field">
              <label htmlFor="lesson-title">Назва</label>
              <input
                id="lesson-title"
                required
                value={lessonTitle}
                onChange={(event) => setLessonTitle(event.target.value)}
              />
            </div>
            <div className="teacher-course__field">
              <label htmlFor="lesson-content">Зміст</label>
              <textarea
                id="lesson-content"
                required
                value={lessonContent}
                onChange={(event) => setLessonContent(event.target.value)}
              />
            </div>
            <label className="teacher-course__checkbox">
              <input
                type="checkbox"
                checked={lessonIsFree}
                onChange={(event) => setLessonIsFree(event.target.checked)}
              />
              Безкоштовний урок
            </label>
            <button type="submit" disabled={createLesson.isPending}>
              Додати урок
            </button>
          </form>

          <h2>Потоки</h2>
          <ul className="teacher-course__cohorts">
            {course.cohorts.map((cohort) => (
              <li key={cohort.id}>
                <Link to={`/teacher/cohorts/${cohort.id}`}>
                  {new Date(cohort.startsAt).toLocaleDateString('uk-UA')} · місць{' '}
                  {cohort.seatsTaken}/{cohort.seatsTotal}
                </Link>
              </li>
            ))}
          </ul>
          <form className="teacher-course__form" onSubmit={handleAddCohort}>
            <h3>Відкрити потік</h3>
            <div className="teacher-course__field">
              <label htmlFor="cohort-starts">Дата початку</label>
              <input
                id="cohort-starts"
                type="date"
                required
                value={cohortStartsAt}
                onChange={(event) => setCohortStartsAt(event.target.value)}
              />
            </div>
            <div className="teacher-course__field">
              <label htmlFor="cohort-ends">Дата завершення</label>
              <input
                id="cohort-ends"
                type="date"
                required
                value={cohortEndsAt}
                onChange={(event) => setCohortEndsAt(event.target.value)}
              />
            </div>
            <div className="teacher-course__field">
              <label htmlFor="cohort-seats">Кількість місць</label>
              <input
                id="cohort-seats"
                type="number"
                min={1}
                required
                value={cohortSeats}
                onChange={(event) => setCohortSeats(Number(event.target.value))}
              />
            </div>
            <button type="submit" disabled={createCohort.isPending}>
              Відкрити потік
            </button>
          </form>
        </section>
      )}
    </AsyncState>
  );
}
