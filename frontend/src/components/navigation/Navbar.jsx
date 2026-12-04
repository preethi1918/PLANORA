import { useState, useEffect } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import BrandMark from '../ui/BrandMark.jsx';

const PUBLIC_NAV_ITEMS = [
  { to: '/features', label: 'Features' },
  { to: '/pricing', label: 'Pricing' },
  { to: '/about', label: 'About' },
  { to: '/faq', label: 'FAQ' },
  { to: '/contact', label: 'Contact' },
];

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const navLinkClass = ({ isActive }) => `nav-link ${isActive ? 'is-active' : ''}`.trim();
  const mobileNavLinkClass = ({ isActive }) =>
    `mobile-nav-link ${isActive ? 'is-active' : ''}`.trim();

  return (
    <header className="site-header" id="top">
      <div className="container header-inner">
        <Link to="/" className="brand" aria-label="Planora home">
          <BrandMark size={26} />
          <span className="brand-name">Planora</span>
        </Link>

        <nav className="primary-nav" aria-label="Primary navigation">
          <ul className="nav-list">
            {PUBLIC_NAV_ITEMS.map((item) => (
              <li key={item.to}>
                <NavLink to={item.to} className={navLinkClass}>
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="header-actions">
          <Link to="/login" className="btn btn-ghost nav-signin">
            Sign in
          </Link>
          <Link to="/pricing" className="btn btn-primary nav-cta">
            Get started
          </Link>
        </div>

        <button
          type="button"
          className="menu-toggle"
          id="menu-toggle"
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          <span
            className="menu-toggle-bar"
            style={mobileOpen ? { transform: 'translateY(6.75px) rotate(45deg)' } : undefined}
            aria-hidden="true"
          />
          <span
            className="menu-toggle-bar"
            style={mobileOpen ? { opacity: 0 } : undefined}
            aria-hidden="true"
          />
          <span
            className="menu-toggle-bar"
            style={mobileOpen ? { transform: 'translateY(-6.75px) rotate(-45deg)' } : undefined}
            aria-hidden="true"
          />
        </button>
      </div>

      {mobileOpen && (
        <div className="mobile-nav" id="mobile-nav">
          <div className="container mobile-nav-inner">
            <nav aria-label="Mobile navigation">
              <ul className="mobile-nav-list">
                {PUBLIC_NAV_ITEMS.map((item) => (
                  <li key={item.to}>
                    <NavLink to={item.to} className={mobileNavLinkClass}>
                      {item.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </nav>
            <div className="mobile-nav-actions">
              <Link to="/login" className="btn btn-secondary">
                Sign in
              </Link>
              <Link to="/register" className="btn btn-primary">
                Get started free
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
