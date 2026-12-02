import { Link, useSearchParams } from 'react-router-dom';
import { AsyncState } from '../components/AsyncState/AsyncState';
import type { components } from '../api/schema';
import { useCourses, useTopics } from '../features/catalog/api';
import './CoursesPage.scss';

type CourseLevel = components['schemas']['CourseLevel'];
type CourseLanguage = components['schemas']['CourseLanguage'];

const LEVEL_LABELS: Record<string, string> = {
  BEGINNER: 'Початковий',
  INTERMEDIATE: 'Середній',
  ADVANCED: 'Просунутий',
};

const LANGUAGE_LABELS: Record<string, string> = {
  UK: 'Українська',
  EN: 'Англійська',
  PL: 'Польська',
};

export function CoursesPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const page = Number(searchParams.get('page') ?? '1');
  const topicId = searchParams.get('topicId') ?? undefined;
  const level = searchParams.get('level') ?? undefined;
  const language = searchParams.get('language') ?? undefined;
  const q = searchParams.get('q') ?? undefined;

  const topicsQuery = useTopics();
  const coursesQuery = useCourses({
    page,
    topicId,
    level: level as CourseLevel | undefined,
    language: language as CourseLanguage | undefined,
    q,
  });

  function updateFilter(key: string, value: string): void {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    next.delete('page');
    setSearchParams(next);
  }

  function goToPage(nextPage: number): void {
    const next = new URLSearchParams(searchParams);
    next.set('page', String(nextPage));
    setSearchParams(next);
  }

  const totalPages = coursesQuery.data?.totalPages ?? 1;

  return (
    <section className="courses-page">
      <h1>Каталог курсів</h1>
      <form className="courses-page__filters" aria-label="Фільтри каталогу">
        <div className="courses-page__field">
          <label htmlFor="filter-topic">Тема</label>
          <select
            id="filter-topic"
            value={topicId ?? ''}
            onChange={(event) => updateFilter('topicId', event.target.value)}
          >
            <option value="">Усі теми</option>
            {topicsQuery.data?.map((topic) => (
              <option key={topic.id} value={topic.id}>
                {topic.name}
              </option>
            ))}
          </select>
        </div>
        <div className="courses-page__field">
          <label htmlFor="filter-level">Рівень</label>
          <select
            id="filter-level"
            value={level ?? ''}
            onChange={(event) => updateFilter('level', event.target.value)}
          >
            <option value="">Усі рівні</option>
            {Object.entries(LEVEL_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="courses-page__field">
          <label htmlFor="filter-language">Мова</label>
          <select
            id="filter-language"
            value={language ?? ''}
            onChange={(event) => updateFilter('language', event.target.value)}
          >
            <option value="">Усі мови</option>
            {Object.entries(LANGUAGE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="courses-page__field">
          <label htmlFor="filter-q">Пошук за назвою</label>
          <input
            id="filter-q"
            type="search"
            defaultValue={q ?? ''}
            onBlur={(event) => updateFilter('q', event.target.value)}
          />
        </div>
      </form>

      <AsyncState
        isLoading={coursesQuery.isLoading}
        isError={coursesQuery.isError}
        error={coursesQuery.error}
        isEmpty={coursesQuery.data?.items.length === 0}
        onRetry={() => coursesQuery.refetch()}
      >
        <ul className="courses-page__list">
          {coursesQuery.data?.items.map((course) => (
            <li key={course.id} className="courses-page__item">
              <Link to={`/courses/${course.id}`} className="courses-page__link">
                {course.title}
              </Link>
              <p className="courses-page__meta">
                {LEVEL_LABELS[course.level] ?? course.level} ·{' '}
                {LANGUAGE_LABELS[course.language] ?? course.language}
              </p>
            </li>
          ))}
        </ul>

        {totalPages > 1 && (
          <nav className="courses-page__pagination" aria-label="Сторінки каталогу">
            {Array.from({ length: totalPages }, (_, index) => index + 1).map((pageNumber) => (
              <button
                key={pageNumber}
                type="button"
                className={
                  pageNumber === page
                    ? 'courses-page__page courses-page__page--active'
                    : 'courses-page__page'
                }
                aria-current={pageNumber === page ? 'page' : undefined}
                onClick={() => goToPage(pageNumber)}
              >
                {pageNumber}
              </button>
            ))}
          </nav>
        )}
      </AsyncState>
    </section>
  );
}
