import { Outlet } from 'react-router-dom';
import { uk } from '../../i18n/uk';
import { Header } from '../Header/Header';
import { Footer } from '../Footer/Footer';
import './Layout.scss';

export function Layout() {
  return (
    <div className="layout">
      <a href="#main-content" className="skip-link">
        {uk.app.skipToContent}
      </a>
      <Header />
      <main id="main-content" className="layout__main">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
