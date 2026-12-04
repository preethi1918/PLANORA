import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, Lock } from 'lucide-react';
import Alert from '../components/ui/Alert.jsx';
import BrandMark from '../components/ui/BrandMark.jsx';
import { useAuth } from '../hooks/useAuth.js';

export default function LoginPage({ onLoginSubmit }) {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, isAdmin, loading, login } = useAuth();

  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const selectedPlan = searchParams.get('plan');
  const selectedCycle = searchParams.get('cycle');
  const fromPath = location.state?.from?.pathname;

  if (!loading && isAuthenticated && !onLoginSubmit) {
    const defaultTarget = isAdmin ? '/admin' : '/dashboard';
    return <Navigate to={fromPath || defaultTarget} replace />;
  }

  const validate = () => {
    const next = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (!form.password) {
      next.password = 'Password is required.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setServerError('');
    if (!validate()) return;

    const payload = {
      email: form.email.trim().toLowerCase(),
      password: form.password,
    };

    setSubmitting(true);
    try {
      if (onLoginSubmit) {
        await onLoginSubmit(payload);
        return;
      }

      const authData = await login(payload);
      const loggedInAdmin = authData?.user?.role === 'ADMIN';
      const target =
        fromPath ||
        (selectedPlan
          ? `/pricing?plan=${encodeURIComponent(selectedPlan)}&cycle=${encodeURIComponent(
              selectedCycle || 'MONTHLY'
            )}`
          : loggedInAdmin
            ? '/admin'
            : '/dashboard');
      navigate(target, { replace: true });
    } catch (err) {
      if (err.fieldErrors && typeof err.fieldErrors === 'object') {
        setErrors((prev) => ({ ...prev, ...err.fieldErrors }));
      }
      setServerError(err.message || 'Invalid email or password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="py-16">
      <div className="container max-w-md">
        <div className="surface-card p-7 sm:p-9 space-y-6">
          <div className="text-center space-y-2">
            <div className="inline-flex justify-center">
              <BrandMark size={32} />
            </div>
            <h1 className="text-2xl font-bold text-navy-950">Sign in to Planora</h1>
            <p className="text-sm text-navy-600">
              Manage your active subscription, invoices, and workspace settings.
            </p>
          </div>

          {selectedPlan && (
            <Alert
              tone="info"
              message={`Sign in to continue with the ${selectedPlan} (${selectedCycle || 'MONTHLY'}) plan.`}
            />
          )}

          {serverError && (
            <Alert tone="error" message={serverError} onClose={() => setServerError('')} />
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label htmlFor="login-email" className="form-label">
                Email address
              </label>
              <input
                id="login-email"
                name="email"
                type="email"
                autoComplete="email"
                className="form-input"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@company.in"
              />
              {errors.email && <p className="form-error">{errors.email}</p>}
            </div>

            <div>
              <label htmlFor="login-password" className="form-label">
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  className="form-input pr-11"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1.5 text-navy-500 hover:text-navy-900"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.password && <p className="form-error">{errors.password}</p>}
            </div>

            <button type="submit" disabled={submitting} className="btn btn-primary btn-full">
              <Lock size={15} />
              {submitting ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <p className="text-center text-sm text-navy-600 pt-2 border-t border-[rgba(17,28,51,0.08)]">
            New to Planora?{' '}
            <Link to="/register" className="font-semibold text-navy-950 underline underline-offset-4">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
