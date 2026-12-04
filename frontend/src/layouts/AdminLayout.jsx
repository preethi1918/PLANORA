import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import BrandMark from '../components/ui/BrandMark.jsx';
import Badge from '../components/ui/Badge.jsx';
import { useAuth } from '../hooks/useAuth.js';

const ADMIN_NAV_ITEMS = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/plans', label: 'Plans & Analytics', icon: BarChart3 },
];

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navClass = ({ isActive }) =>
    `flex items-center gap-3 rounded-[10px] px-3.5 py-2.5 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-navy-900 text-[var(--text-on-dark)] shadow-xs'
        : 'text-navy-600 hover:bg-[var(--bg-subtle)] hover:text-navy-950'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-page)]">
      <header className="sticky top-0 z-40 border-b border-[rgba(17,28,51,0.08)] bg-[rgba(250,248,245,0.95)] backdrop-blur">
        <div className="container flex items-center justify-between gap-4 min-h-[68px]">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen((prev) => !prev)}
              className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-[10px] border border-[rgba(17,28,51,0.13)] bg-white text-navy-900"
              aria-label={sidebarOpen ? 'Close admin menu' : 'Open admin menu'}
              aria-expanded={sidebarOpen}
            >
              {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
            <Link to="/" className="brand" aria-label="Planora home">
              <BrandMark size={24} />
              <span className="brand-name">Planora</span>
            </Link>
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-navy-600 border-l border-[rgba(17,28,51,0.12)] pl-3">
              <ShieldCheck size={14} className="text-[var(--accent-lime-ink)]" />
              Admin Portal
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <Link to="/dashboard" className="hidden sm:inline-flex btn btn-secondary btn-sm">
              Member Workspace
            </Link>
            <button type="button" onClick={handleLogout} className="btn btn-primary btn-sm">
              <LogOut size={14} />
              Logout
            </button>
          </div>
        </div>
      </header>

      <div className="container flex-1 py-8">
        <div className="grid gap-8 lg:grid-cols-12 items-start">
          <aside
            aria-label="Admin navigation"
            className={`lg:col-span-3 space-y-5 ${sidebarOpen ? 'block' : 'hidden lg:block'}`}
          >
            <div className="surface-card p-4 space-y-4">
              <div className="px-2 pb-3 border-b border-[rgba(17,28,51,0.08)]">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-navy-950 truncate">
                    {user?.fullName || 'Platform Admin'}
                  </p>
                  <Badge status="ADMIN" />
                </div>
                <p className="text-xs text-navy-500 truncate mt-0.5">{user?.email}</p>
              </div>

              <nav className="space-y-1">
                {ADMIN_NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={end}
                    className={navClass}
                    onClick={() => setSidebarOpen(false)}
                  >
                    <Icon size={16} />
                    <span>{label}</span>
                  </NavLink>
                ))}
              </nav>
            </div>
          </aside>

          <main id="admin-main" className="lg:col-span-9 min-w-0">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
