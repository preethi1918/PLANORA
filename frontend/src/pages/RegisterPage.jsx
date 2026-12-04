import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, UserPlus } from 'lucide-react';
import Alert from '../components/ui/Alert.jsx';
import BrandMark from '../components/ui/BrandMark.jsx';
import { useAuth } from '../hooks/useAuth.js';

export default function RegisterPage({ onRegisterSubmit }) {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { isAuthenticated, loading, register } = useAuth();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const selectedPlan = searchParams.get('plan');
  const selectedCycle = searchParams.get('cycle');

  if (!loading && isAuthenticated && !onRegisterSubmit) {
    return <Navigate to="/dashboard" replace />;
  }

  const validate = () => {
    const next = {};
    if (form.fullName.trim().length < 2) {
      next.fullName = 'Full name must be at least 2 characters.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (form.password.length < 8) {
      next.password = 'Password must be at least 8 characters long.';
    }
    if (form.confirmPassword !== form.password) {
      next.confirmPassword = 'Passwords do not match.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setServerError('');
    if (!validate()) return;

    const payload = {
      fullName: form.fullName.trim(),
      email: form.email.trim().toLowerCase(),
      password: form.password,
      confirmPassword: form.confirmPassword,
    };

    setSubmitting(true);
    try {
      if (onRegisterSubmit) {
        await onRegisterSubmit(payload);
        return;
      }

      await register(payload);
      const target = selectedPlan
        ? `/pricing?plan=${encodeURIComponent(selectedPlan)}&cycle=${encodeURIComponent(
            selectedCycle || 'MONTHLY'
          )}`
        : '/dashboard';
      navigate(target, { replace: true });
    } catch (err) {
      if (err.fieldErrors && typeof err.fieldErrors === 'object') {
        setErrors((prev) => ({ ...prev, ...err.fieldErrors }));
      }
      setServerError(err.message || 'Unable to complete registration.');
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
            <h1 className="text-2xl font-bold text-navy-950">Create your Planora account</h1>
            <p className="text-sm text-navy-600">
              Start free with 3 projects and upgrade anytime as your team grows.
            </p>
          </div>

          {selectedPlan && (
            <Alert
              tone="info"
              message={`You selected the ${selectedPlan} (${selectedCycle || 'MONTHLY'}) plan. Create your account to continue.`}
            />
          )}

          {serverError && (
            <Alert tone="error" message={serverError} onClose={() => setServerError('')} />
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label htmlFor="register-full-name" className="form-label">
                Full name
              </label>
              <input
                id="register-full-name"
                name="fullName"
                type="text"
                autoComplete="name"
                className="form-input"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                placeholder="Aarav Mehta"
              />
              {errors.fullName && <p className="form-error">{errors.fullName}</p>}
            </div>

            <div>
              <label htmlFor="register-email" className="form-label">
                Work email
              </label>
              <input
                id="register-email"
                name="email"
                type="email"
                autoComplete="email"
                className="form-input"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="aarav@company.in"
              />
              {errors.email && <p className="form-error">{errors.email}</p>}
            </div>

            <div>
              <label htmlFor="register-password" className="form-label">
                Password
              </label>
              <div className="relative">
                <input
                  id="register-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  className="form-input pr-11"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Minimum 8 characters"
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

            <div>
              <label htmlFor="register-confirm-password" className="form-label">
                Confirm password
              </label>
              <input
                id="register-confirm-password"
                name="confirmPassword"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                className="form-input"
                value={form.confirmPassword}
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                placeholder="Re-enter your password"
              />
              {errors.confirmPassword && <p className="form-error">{errors.confirmPassword}</p>}
            </div>

            <button type="submit" disabled={submitting} className="btn btn-primary btn-full">
              <UserPlus size={15} />
              {submitting ? 'Creating account...' : 'Create account'}
            </button>
          </form>

          <p className="text-center text-sm text-navy-600 pt-2 border-t border-[rgba(17,28,51,0.08)]">
            Already have a Planora account?{' '}
            <Link to="/login" className="font-semibold text-navy-950 underline underline-offset-4">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
