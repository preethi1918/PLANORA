import { useState, useEffect } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, LogOut, Shield } from 'lucide-react';
import BrandMark from '../ui/BrandMark.jsx';
import { useAuth } from '../../hooks/useAuth.js';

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
  const navigate = useNavigate();
  const { isAuthenticated, isAdmin, user, logout } = useAuth();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen]);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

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
          {isAuthenticated ? (
            <>
              {isAdmin && (
                <Link to="/admin" className="btn btn-ghost nav-admin">
                  <Shield size={15} />
                  Admin
                </Link>
              )}
              <Link to="/dashboard" className="btn btn-secondary nav-dashboard">
                <LayoutDashboard size={15} />
                Dashboard
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="btn btn-primary nav-logout"
                aria-label={`Logout ${user?.fullName || ''}`.trim()}
              >
                <LogOut size={15} />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost nav-signin">
                Login
              </Link>
              <Link to="/register" className="btn btn-primary nav-cta">
                Register
              </Link>
            </>
          )}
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
              {isAuthenticated ? (
                <>
                  {isAdmin && (
                    <Link to="/admin" className="btn btn-secondary">
                      Admin
                    </Link>
                  )}
                  <Link to="/dashboard" className="btn btn-secondary">
                    Dashboard
                  </Link>
                  <button type="button" onClick={handleLogout} className="btn btn-primary">
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" className="btn btn-secondary">
                    Login
                  </Link>
                  <Link to="/register" className="btn btn-primary">
                    Register
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
