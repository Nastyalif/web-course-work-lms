import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { AsyncState } from '../components/AsyncState/AsyncState';
import { ApiError } from '../api/client';
import {
  useCohortStudents,
  useCohortSubmissions,
  useGradeSubmission,
} from '../features/teacher/api';
import './TeacherCohortPage.scss';

export function TeacherCohortPage() {
  const { id } = useParams<{ id: string }>();
  const studentsQuery = useCohortStudents(id);
  const submissionsQuery = useCohortSubmissions(id);
  const gradeSubmission = useGradeSubmission(id);

  const [grades, setGrades] = useState<Record<string, string>>({});
  const [comments, setComments] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  function handleGrade(submissionId: string): void {
    const gradeValue = Number(grades[submissionId] ?? '0');
    setError(null);
    gradeSubmission.mutate(
      { submissionId, grade: { grade: gradeValue, comment: comments[submissionId] } },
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
    <section className="teacher-cohort">
      <h1>Потік курсу</h1>

      <h2>Студенти</h2>
      <AsyncState
        isLoading={studentsQuery.isLoading}
        isError={studentsQuery.isError}
        error={studentsQuery.error}
        isEmpty={studentsQuery.data?.length === 0}
        onRetry={() => studentsQuery.refetch()}
      >
        <ul className="teacher-cohort__students">
          {studentsQuery.data?.map((student) => (
            <li key={student.userId}>
              {student.fullName} ({student.email}) · прогрес {student.progressPercent}%
            </li>
          ))}
        </ul>
      </AsyncState>

      <h2>Роботи на перевірку</h2>
      {error && <p className="teacher-cohort__error">{error}</p>}
      <AsyncState
        isLoading={submissionsQuery.isLoading}
        isError={submissionsQuery.isError}
        error={submissionsQuery.error}
        isEmpty={submissionsQuery.data?.length === 0}
        onRetry={() => submissionsQuery.refetch()}
      >
        <ul className="teacher-cohort__submissions">
          {submissionsQuery.data?.map((submission) => (
            <li key={submission.id} className="teacher-cohort__submission">
              <p>{submission.fileName}</p>
              <a href={`/api/submissions/${submission.id}/file`}>Завантажити файл</a>
              <div className="teacher-cohort__grade-form">
                <input
                  type="number"
                  min={0}
                  max={100}
                  placeholder="Оцінка"
                  value={grades[submission.id] ?? submission.grade ?? ''}
                  onChange={(event) =>
                    setGrades((prev) => ({ ...prev, [submission.id]: event.target.value }))
                  }
                />
                <input
                  type="text"
                  placeholder="Коментар"
                  value={comments[submission.id] ?? submission.comment ?? ''}
                  onChange={(event) =>
                    setComments((prev) => ({ ...prev, [submission.id]: event.target.value }))
                  }
                />
                <button type="button" onClick={() => handleGrade(submission.id)}>
                  Оцінити
                </button>
              </div>
            </li>
          ))}
        </ul>
      </AsyncState>
    </section>
  );
}
