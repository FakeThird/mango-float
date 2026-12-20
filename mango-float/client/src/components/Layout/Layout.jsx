// File: client/src/components/Layout/Layout.jsx
// Purpose: Page frame with the header, navigation links, and routed page content.

import { NavLink, Outlet, useLocation } from 'react-router-dom';
import Backdrop from '../Backdrop/Backdrop.jsx';
import CreditsFooter from '../CreditsFooter/CreditsFooter.jsx';
import Icon from '../Icon/Icon.jsx';
import './Layout.css';

const LINKS = [
  { to: '/', label: 'Home' },
  { to: '/library', label: 'Library' },
  { to: '/search', label: 'Search' },
];

export default function Layout() {
  const location = useLocation();

  return (
    <div className="layout">
      <Backdrop />
      <header className="layout__header">
        <div className="layout__bar container">
          <span className="layout__brand">
            <span className="layout__logo">
              <Icon name="layers" />
            </span>
            Mango Float
          </span>
          <nav className="layout__nav" aria-label="Main">
            {LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                className={({ isActive }) =>
                  isActive ? 'layout__link layout__link--active' : 'layout__link'
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main key={location.pathname} className="layout__main container page-enter">
        <Outlet />
      </main>
      <CreditsFooter />
    </div>
  );
}