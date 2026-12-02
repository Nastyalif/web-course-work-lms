import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AsyncState } from '../components/AsyncState/AsyncState';
import { ApiError } from '../api/client';
import { useCourse } from '../features/catalog/api';
import { useEnrollInCohort } from '../features/enrollments/api';
import './CourseDetailPage.scss';

const LEVEL_LABELS: Record<string, string> = {
  BEGINNER: 'Початковий',
  INTERMEDIATE: 'Середній',
  ADVANCED: 'Просунутий',
};

function formatDate(value: string): string {
  return new Date(value).toLocaleDateString('uk-UA');
}

export function CourseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const courseQuery = useCourse(id);
  const enrollMutation = useEnrollInCohort();
  const [enrollError, setEnrollError] = useState<string | null>(null);
  const [enrolledCohortId, setEnrolledCohortId] = useState<string | null>(null);

  function handleEnroll(cohortId: string): void {
    setEnrollError(null);
    enrollMutation.mutate(cohortId, {
      onSuccess: () => setEnrolledCohortId(cohortId),
      onError: (error) => {
        setEnrollError(error instanceof ApiError ? error.problem.title : 'Сталася помилка');
      },
    });
  }

  return (
    <AsyncState
      isLoading={courseQuery.isLoading}
      isError={courseQuery.isError}
      error={courseQuery.error}
      onRetry={() => courseQuery.refetch()}
    >
      {courseQuery.data && (
        <section className="course-detail">
          <h1>{courseQuery.data.title}</h1>
          <p className="course-detail__meta">
            {LEVEL_LABELS[courseQuery.data.level] ?? courseQuery.data.level} · Викладач:{' '}
            {courseQuery.data.teacher.fullName}
          </p>
          <p className="course-detail__description">{courseQuery.data.description}</p>

          <h2>Програма курсу</h2>
          <ol className="course-detail__lessons">
            {courseQuery.data.lessons.map((lesson) =>
              lesson.isFree ? (
                <li key={lesson.id}>
                  <Link to={`/lessons/${lesson.id}`}>{lesson.title}</Link>{' '}
                  <span className="course-detail__badge">безкоштовно</span>
                </li>
              ) : (
                <li key={lesson.id}>{lesson.title}</li>
              ),
            )}
          </ol>

          <h2>Потоки</h2>
          {courseQuery.data.cohorts.length === 0 && <p>Поки немає відкритих потоків.</p>}
          <ul className="course-detail__cohorts">
            {courseQuery.data.cohorts.map((cohort) => {
              const seatsLeft = cohort.seatsTotal - cohort.seatsTaken;
              const isFull = seatsLeft <= 0;
              const isEnrolled = enrolledCohortId === cohort.id;
              return (
                <li key={cohort.id} className="course-detail__cohort">
                  <p>
                    {formatDate(cohort.startsAt)} – {formatDate(cohort.endsAt)}
                  </p>
                  <p>Вільних місць: {Math.max(seatsLeft, 0)}</p>
                  <button
                    type="button"
                    disabled={isFull || enrollMutation.isPending || isEnrolled}
                    onClick={() => handleEnroll(cohort.id)}
                  >
                    {isEnrolled ? 'Ви записані' : isFull ? 'Місць немає' : 'Записатися'}
                  </button>
                </li>
              );
            })}
          </ul>
          {enrollError && <p className="course-detail__error">{enrollError}</p>}
        </section>
      )}
    </AsyncState>
  );
}
