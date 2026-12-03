import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { uk } from '../../i18n/uk';
import { useAuth } from '../../features/auth/AuthContext';
import './Header.scss';

function navLinkClassName({ isActive }: { isActive: boolean }): string {
  return isActive ? 'header__link header__link--active' : 'header__link';
}

export function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout(): Promise<void> {
    await logout();
    setIsMenuOpen(false);
    navigate('/');
  }

  const navItems: { to: string; label: string }[] = [{ to: '/courses', label: uk.nav.courses }];
  if (user?.role === 'STUDENT') {
    navItems.push(
      { to: '/my/learning', label: uk.nav.myLearning },
      { to: '/my/submissions', label: uk.nav.mySubmissions },
    );
  }
  if (user?.role === 'TEACHER') {
    navItems.push({ to: '/teacher/courses', label: uk.nav.teacherCourses });
  }
  if (user?.role === 'ADMIN') {
    navItems.push({ to: '/admin/courses', label: uk.nav.adminCourses });
  }

  return (
    <header className="header">
      <div className="header__bar">
        <NavLink to="/" className="header__logo">
          {uk.app.title}
        </NavLink>
        <button
          type="button"
          className="header__burger"
          aria-expanded={isMenuOpen}
          aria-controls="header-nav"
          aria-label={isMenuOpen ? uk.nav.closeMenu : uk.nav.menu}
          onClick={() => setIsMenuOpen((open) => !open)}
        >
          <span className="header__burger-line" aria-hidden="true" />
          <span className="header__burger-line" aria-hidden="true" />
          <span className="header__burger-line" aria-hidden="true" />
        </button>
      </div>
      <nav
        id="header-nav"
        className={`header__nav ${isMenuOpen ? 'header__nav--open' : ''}`}
        aria-label={uk.nav.menu}
      >
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={navLinkClassName}
            onClick={() => setIsMenuOpen(false)}
          >
            {item.label}
          </NavLink>
        ))}
        {user ? (
          <button type="button" className="header__logout" onClick={handleLogout}>
            {uk.nav.logout}
          </button>
        ) : (
          <>
            <NavLink to="/login" className={navLinkClassName} onClick={() => setIsMenuOpen(false)}>
              {uk.nav.login}
            </NavLink>
            <NavLink
              to="/register"
              className={navLinkClassName}
              onClick={() => setIsMenuOpen(false)}
            >
              {uk.nav.register}
            </NavLink>
          </>
        )}
      </nav>
    </header>
  );
}
