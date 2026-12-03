import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AsyncState } from '../components/AsyncState/AsyncState';
import { ApiError } from '../api/client';
import {
  useAdminCourses,
  useAdminTeachers,
  useAssignTeacher,
  useSetPublication,
} from '../features/admin/api';
import './AdminCoursesPage.scss';

const STATUS_LABELS: Record<string, string> = {
  DRAFT: 'Чернетка',
  PUBLISHED: 'Опубліковано',
};

export function AdminCoursesPage() {
  const coursesQuery = useAdminCourses();
  const teachersQuery = useAdminTeachers();
  const setPublication = useSetPublication();
  const assignTeacher = useAssignTeacher();
  const [selectedTeachers, setSelectedTeachers] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  function handleTogglePublication(courseId: string, currentStatus: string): void {
    setError(null);
    setPublication.mutate(
      { courseId, status: currentStatus === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED' },
      {
        onError: (submitError) => {
          setError(
            submitError instanceof ApiError ? submitError.problem.title : 'Сталася помилка.',
          );
        },
      },
    );
  }

  function handleAssignTeacher(courseId: string): void {
    const teacherId = selectedTeachers[courseId];
    if (!teacherId) {
      return;
    }
    setError(null);
    assignTeacher.mutate(
      { courseId, teacherId },
      {
        onError: (submitError) => {
          setError(
            submitError instanceof ApiError ? submitError.problem.title : 'Сталася помилка.',
          );
        },
      },
    );
  }

  return (
    <section className="admin-courses">
      <h1>Адміністрування курсів</h1>
      {error && <p className="admin-courses__error">{error}</p>}
      <AsyncState
        isLoading={coursesQuery.isLoading}
        isError={coursesQuery.isError}
        error={coursesQuery.error}
        isEmpty={coursesQuery.data?.items.length === 0}
        onRetry={() => coursesQuery.refetch()}
      >
        <ul className="admin-courses__list">
          {coursesQuery.data?.items.map((course) => (
            <li key={course.id} className="admin-courses__item">
              <h2>{course.title}</h2>
              <p>
                {STATUS_LABELS[course.status] ?? course.status} · Викладач:{' '}
                {course.teacher.fullName}
              </p>
              <button
                type="button"
                onClick={() => handleTogglePublication(course.id, course.status)}
              >
                {course.status === 'PUBLISHED' ? 'Зняти з публікації' : 'Опублікувати'}
              </button>

              <div className="admin-courses__assign">
                <select
                  value={selectedTeachers[course.id] ?? ''}
                  onChange={(event) =>
                    setSelectedTeachers((prev) => ({ ...prev, [course.id]: event.target.value }))
                  }
                >
                  <option value="">Оберіть викладача</option>
                  {teachersQuery.data?.map((teacher) => (
                    <option key={teacher.id} value={teacher.id}>
                      {teacher.fullName}
                    </option>
                  ))}
                </select>
                <button type="button" onClick={() => handleAssignTeacher(course.id)}>
                  Призначити
                </button>
              </div>

              {course.cohorts.length > 0 && (
                <ul className="admin-courses__cohorts">
                  {course.cohorts.map((cohort) => (
                    <li key={cohort.id}>
                      <Link to={`/admin/cohorts/${cohort.id}/report`}>
                        Звіт за потоком {new Date(cohort.startsAt).toLocaleDateString('uk-UA')}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      </AsyncState>
    </section>
  );
}
