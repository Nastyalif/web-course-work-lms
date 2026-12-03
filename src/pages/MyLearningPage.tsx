import { Link } from 'react-router-dom';
import { AsyncState } from '../components/AsyncState/AsyncState';
import { useMyEnrollments } from '../features/my-learning/api';
import './MyLearningPage.scss';

const STATUS_LABELS: Record<string, string> = {
  ACTIVE: 'Активний',
  CANCELLED: 'Скасований',
  COMPLETED: 'Завершений',
};

export function MyLearningPage() {
  const enrollmentsQuery = useMyEnrollments();

  return (
    <section>
      <h1>Моє навчання</h1>
      <AsyncState
        isLoading={enrollmentsQuery.isLoading}
        isError={enrollmentsQuery.isError}
        error={enrollmentsQuery.error}
        isEmpty={enrollmentsQuery.data?.length === 0}
        onRetry={() => enrollmentsQuery.refetch()}
      >
        <ul className="my-learning__list">
          {enrollmentsQuery.data?.map((enrollment) => (
            <li key={enrollment.id} className="my-learning__item">
              <Link to={`/my/learning/${enrollment.id}`} className="my-learning__link">
                {enrollment.course.title}
              </Link>
              <p className="my-learning__meta">
                {STATUS_LABELS[enrollment.status] ?? enrollment.status} · прогрес{' '}
                {enrollment.progressPercent}%
              </p>
            </li>
          ))}
        </ul>
      </AsyncState>
    </section>
  );
}
