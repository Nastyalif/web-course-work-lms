import { useParams } from 'react-router-dom';
import { AsyncState } from '../components/AsyncState/AsyncState';
import { useLesson } from '../features/lessons/api';
import './LessonPage.scss';

export function LessonPage() {
  const { id } = useParams<{ id: string }>();
  const lessonQuery = useLesson(id);

  return (
    <AsyncState
      isLoading={lessonQuery.isLoading}
      isError={lessonQuery.isError}
      error={lessonQuery.error}
      onRetry={() => lessonQuery.refetch()}
    >
      {lessonQuery.data && (
        <section className="lesson-page">
          <h1>{lessonQuery.data.title}</h1>
          <p className="lesson-page__content">{lessonQuery.data.content}</p>
          {lessonQuery.data.materials.length > 0 && (
            <>
              <h2>Матеріали</h2>
              <ul className="lesson-page__materials">
                {lessonQuery.data.materials.map((material) =>
                  material.kind === 'LINK' ? (
                    <li key={material.id}>
                      <a href={material.value} target="_blank" rel="noreferrer">
                        {material.title}
                      </a>
                    </li>
                  ) : (
                    <li key={material.id}>
                      <strong>{material.title}:</strong> {material.value}
                    </li>
                  ),
                )}
              </ul>
            </>
          )}
        </section>
      )}
    </AsyncState>
  );
}
