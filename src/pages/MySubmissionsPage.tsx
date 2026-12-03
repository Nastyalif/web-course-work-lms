import { AsyncState } from '../components/AsyncState/AsyncState';
import { useMySubmissions } from '../features/my-learning/api';
import './MySubmissionsPage.scss';

export function MySubmissionsPage() {
  const submissionsQuery = useMySubmissions();

  return (
    <section>
      <h1>Мої роботи</h1>
      <AsyncState
        isLoading={submissionsQuery.isLoading}
        isError={submissionsQuery.isError}
        error={submissionsQuery.error}
        isEmpty={submissionsQuery.data?.length === 0}
        onRetry={() => submissionsQuery.refetch()}
      >
        <ul className="my-submissions__list">
          {submissionsQuery.data?.map((submission) => (
            <li key={submission.id} className="my-submissions__item">
              <p className="my-submissions__file">{submission.fileName}</p>
              <p className="my-submissions__meta">
                {submission.grade !== null
                  ? `Оцінка: ${submission.grade}${
                      submission.comment ? ` · ${submission.comment}` : ''
                    }`
                  : 'Очікує перевірки'}
              </p>
            </li>
          ))}
        </ul>
      </AsyncState>
    </section>
  );
}
