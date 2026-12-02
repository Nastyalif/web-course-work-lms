import { uk } from '../../i18n/uk';
import './Footer.scss';

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="footer">
      <p className="footer__text">
        {uk.app.title} © {year}. {uk.footer.rights}.
      </p>
    </footer>
  );
}
