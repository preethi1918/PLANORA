import { Link, useNavigate } from 'react-router-dom';
import { LogOut, ShieldCheck, User as UserIcon } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.js';
import Badge from '../components/ui/Badge.jsx';

export default function DashboardPage({ mode = 'user' }) {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <section className="py-12">
      <div className="container max-w-4xl space-y-6">
        <div className="surface-card p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-bold text-navy-950">
                {mode === 'admin' ? 'Admin Workspace' : `Welcome, ${user?.fullName || 'Member'}`}
              </h1>
              <Badge status={isAdmin ? 'ADMIN' : 'USER'} />
            </div>
            <p className="text-sm text-navy-600">
              Authenticated session active for <span className="font-medium text-navy-900">{user?.email}</span>
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link to="/pricing" className="btn btn-secondary btn-sm">
              View Plans
            </Link>
            <button type="button" onClick={handleLogout} className="btn btn-primary btn-sm">
              <LogOut size={14} />
              Logout
            </button>
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <div className="surface-card p-6 space-y-3">
            <div className="flex items-center gap-2 text-navy-950 font-semibold">
              <UserIcon size={18} className="text-[var(--accent-lime-ink)]" />
              <h2>Authenticated Account</h2>
            </div>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-navy-500">Full Name</dt>
                <dd className="font-medium text-navy-900">{user?.fullName}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-navy-500">Email</dt>
                <dd className="font-medium text-navy-900">{user?.email}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-navy-500">Status</dt>
                <dd>
                  <Badge status={user?.status || 'ACTIVE'} />
                </dd>
              </div>
            </dl>
          </div>

          <div className="surface-card p-6 space-y-3">
            <div className="flex items-center gap-2 text-navy-950 font-semibold">
              <ShieldCheck size={18} className="text-[var(--accent-lime-ink)]" />
              <h2>Session & Access</h2>
            </div>
            <p className="text-sm text-navy-600 leading-relaxed">
              Your JWT credentials are attached automatically to protected API requests. Role-based
              access controls restrict administrator routes to authorized ADMIN accounts.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
