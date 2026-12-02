import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import './HomePage.scss';

export function HomePage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const trimmed = query.trim();
    navigate(trimmed ? `/courses?q=${encodeURIComponent(trimmed)}` : '/courses');
  }

  return (
    <section className="home">
      <h1 className="home__title">Платформа онлайн-курсів</h1>
      <p className="home__description">
        Знайдіть курс для навчання серед десятків тем і рівнів складності.
      </p>
      <form className="home__search" role="search" onSubmit={handleSubmit}>
        <label htmlFor="home-search-input" className="home__search-label">
          Пошук курсів
        </label>
        <div className="home__search-row">
          <input
            id="home-search-input"
            type="search"
            className="home__search-input"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Наприклад, JavaScript"
          />
          <button type="submit" className="home__search-button">
            Шукати
          </button>
        </div>
      </form>
    </section>
  );
}
