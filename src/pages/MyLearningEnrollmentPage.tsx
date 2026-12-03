import { useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { AsyncState } from '../components/AsyncState/AsyncState';
import { ApiError } from '../api/client';
import { useCourse } from '../features/catalog/api';
import {
  useEnrollmentProgress,
  useMarkLessonComplete,
  useMyEnrollments,
  useMySubmissions,
  useUnmarkLessonComplete,
  useUploadSubmission,
} from '../features/my-learning/api';
import './MyLearningEnrollmentPage.scss';

export function MyLearningEnrollmentPage() {
  const { enrollmentId } = useParams<{ enrollmentId: string }>();
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const [uploadError, setUploadError] = useState<string | null>(null);

  const enrollmentsQuery = useMyEnrollments();
  const enrollment = enrollmentsQuery.data?.find((entry) => entry.id === enrollmentId);

  const courseQuery = useCourse(enrollment?.course.id);
  const progressQuery = useEnrollmentProgress(enrollmentId);
  const submissionsQuery = useMySubmissions();

  const markComplete = useMarkLessonComplete(enrollmentId ?? '');
  const unmarkComplete = useUnmarkLessonComplete(enrollmentId ?? '');
  const uploadSubmission = useUploadSubmission(enrollmentId ?? '');

  const completedLessonIds = new Set(progressQuery.data?.completedLessonIds ?? []);

  function handleToggle(lessonId: string, isCompleted: boolean): void {
    if (isCompleted) {
      unmarkComplete.mutate(lessonId);
    } else {
      markComplete.mutate(lessonId);
    }
  }

  function handleUpload(lessonId: string): void {
    const input = fileInputRefs.current[lessonId];
    const file = input?.files?.[0];
    if (!file) {
      return;
    }
    setUploadError(null);
    uploadSubmission.mutate(
      { lessonId, file },
      {
        onError: (error) => {
          setUploadError(error instanceof ApiError ? error.problem.title : 'Сталася помилка.');
        },
      },
    );
  }

  const isLoading = enrollmentsQuery.isLoading || courseQuery.isLoading || progressQuery.isLoading;
  const isError = enrollmentsQuery.isError || courseQuery.isError || progressQuery.isError;

  return (
    <AsyncState
      isLoading={isLoading}
      isError={isError}
      error={enrollmentsQuery.error ?? courseQuery.error ?? progressQuery.error}
      onRetry={() => {
        void enrollmentsQuery.refetch();
        void courseQuery.refetch();
        void progressQuery.refetch();
      }}
    >
      {enrollment && courseQuery.data && progressQuery.data && (
        <section className="my-enrollment">
          <h1>{enrollment.course.title}</h1>
          <p className="my-enrollment__progress">Прогрес: {progressQuery.data.percent}%</p>
          {uploadError && <p className="my-enrollment__error">{uploadError}</p>}
          <ol className="my-enrollment__lessons">
            {courseQuery.data.lessons.map((lesson) => {
              const isCompleted = completedLessonIds.has(lesson.id);
              const submission = submissionsQuery.data?.find(
                (entry) => entry.lessonId === lesson.id,
              );
              return (
                <li key={lesson.id} className="my-enrollment__lesson">
                  <label>
                    <input
                      type="checkbox"
                      checked={isCompleted}
                      onChange={() => handleToggle(lesson.id, isCompleted)}
                    />
                    {lesson.title}
                  </label>
                  <div className="my-enrollment__submission">
                    <input
                      type="file"
                      ref={(element) => {
                        fileInputRefs.current[lesson.id] = element;
                      }}
                    />
                    <button type="button" onClick={() => handleUpload(lesson.id)}>
                      Надіслати домашню роботу
                    </button>
                    {submission && (
                      <p className="my-enrollment__grade">
                        {submission.grade !== null
                          ? `Оцінка: ${submission.grade}${
                              submission.comment ? ` · ${submission.comment}` : ''
                            }`
                          : 'Роботу надіслано, очікує перевірки'}
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      )}
    </AsyncState>
  );
}
