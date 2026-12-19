// File: client/src/components/Layout/Layout.jsx
// Purpose: Page frame with the header, navigation links, and routed page content.

import { NavLink, Outlet } from 'react-router-dom';
import CreditsFooter from '../CreditsFooter/CreditsFooter.jsx';
import './Layout.css';

const LINKS = [
  { to: '/', label: 'Home' },
  { to: '/library', label: 'Library' },
  { to: '/search', label: 'Search' },
];

export default function Layout() {
  return (
    <div className="layout">
      <header className="layout__header">
        <span className="layout__brand">Mango Float</span>
        <nav className="layout__nav">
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
      </header>
      <main className="layout__main">
        <Outlet />
      </main>
      <CreditsFooter />
    </div>
  );
}