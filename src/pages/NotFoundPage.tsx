import { Link } from 'react-router-dom';
import { uk } from '../i18n/uk';
import './NotFoundPage.scss';

export function NotFoundPage() {
  return (
    <section className="not-found">
      <h1 className="not-found__title">{uk.notFound.title}</h1>
      <p className="not-found__description">{uk.notFound.description}</p>
      <Link to="/" className="not-found__link">
        {uk.notFound.backHome}
      </Link>
    </section>
  );
}
