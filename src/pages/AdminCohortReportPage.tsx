import { useParams } from 'react-router-dom';
import { AsyncState } from '../components/AsyncState/AsyncState';
import { useAdminCohortReport } from '../features/admin/api';
import './AdminCohortReportPage.scss';

export function AdminCohortReportPage() {
  const { id } = useParams<{ id: string }>();
  const reportQuery = useAdminCohortReport(id);

  return (
    <section className="admin-report">
      <h1>Звіт успішності потоку</h1>
      <AsyncState
        isLoading={reportQuery.isLoading}
        isError={reportQuery.isError}
        error={reportQuery.error}
        onRetry={() => reportQuery.refetch()}
      >
        {reportQuery.data && (
          <>
            <p className="admin-report__summary">
              Середній прогрес: {Math.round(reportQuery.data.averagePercent)}% · Середня оцінка:{' '}
              {reportQuery.data.averageGrade ?? 'немає даних'}
            </p>
            <table className="admin-report__table">
              <thead>
                <tr>
                  <th>Студент</th>
                  <th>Прогрес</th>
                  <th>Середня оцінка</th>
                </tr>
              </thead>
              <tbody>
                {reportQuery.data.students.map((student) => (
                  <tr key={student.userId}>
                    <td>{student.fullName}</td>
                    <td>{student.progressPercent}%</td>
                    <td>{student.averageGrade ?? '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </AsyncState>
    </section>
  );
}
