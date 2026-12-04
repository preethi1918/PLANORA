import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarClock,
  CreditCard,
  History,
  Layers,
  RefreshCw,
  Sparkles,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.js';
import { subscriptionService } from '../../services/subscriptionService.js';
import { formatInr } from '../../utils/pricing.js';
import { formatDate } from '../../utils/format.js';
import Alert from '../../components/ui/Alert.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Spinner from '../../components/ui/Spinner.jsx';

export default function DashboardOverviewPage() {
  const { user } = useAuth();
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await subscriptionService.getMySubscriptions();
      setOverview(data);
    } catch (err) {
      setError(err.message || 'Unable to load subscription overview.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const activeSub = overview?.activeSubscription || null;
  const subscriptions = overview?.subscriptions || [];
  const pendingSub = !activeSub
    ? subscriptions.find((s) => s.status === 'PENDING') || null
    : null;
  const displayedSub = activeSub || pendingSub;
  const recentHistory = (overview?.history || []).slice(0, 5);

  const monthlyCost = displayedSub
    ? displayedSub.billingCycle === 'YEARLY'
      ? displayedSub.plan?.yearlyMonthlyEquivalentInr ?? Math.round((displayedSub.amountInr || 0) / 12)
      : displayedSub.amountInr ?? displayedSub.plan?.monthlyPriceInr ?? 0
    : 0;

  return (
    <div className="space-y-6">
      <div className="surface-card p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent-lime-ink)]">
            Account Overview
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-navy-950">
            Welcome, {user?.fullName || 'Member'}
          </h1>
          <p className="text-sm text-navy-600">
            Signed in as <span className="font-medium text-navy-900">{user?.email}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link to="/pricing" className="btn btn-secondary btn-sm">
            View Plans
          </Link>
          <Link to="/dashboard/subscription" className="btn btn-primary btn-sm">
            Manage Subscription
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="surface-card p-10 flex items-center justify-center">
          <Spinner label="Loading your subscription overview..." />
        </div>
      ) : error ? (
        <div className="surface-card p-6 space-y-4">
          <Alert tone="error" title="Could not load dashboard data" message={error} />
          <button type="button" onClick={loadOverview} className="btn btn-secondary btn-sm">
            <RefreshCw size={14} />
            Retry
          </button>
        </div>
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            <div className="surface-card p-5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-navy-500">
                  Current Plan
                </span>
                {displayedSub ? (
                  <Badge status={displayedSub.status} />
                ) : (
                  <Badge status="NONE" variant="neutral">
                    No Plan
                  </Badge>
                )}
              </div>
              <p className="text-xl font-bold text-navy-950">
                {displayedSub ? displayedSub.plan?.name : 'No active subscription'}
              </p>
              <p className="text-xs text-navy-500">
                {displayedSub
                  ? `${displayedSub.billingCycle === 'YEARLY' ? 'Annual' : 'Monthly'} billing cycle`
                  : 'Choose Starter free or upgrade to a team plan'}
              </p>
            </div>

            <div className="surface-card p-5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-navy-500">
                  Monthly Cost
                </span>
                <CreditCard size={16} className="text-[var(--accent-lime-ink)]" />
              </div>
              <p className="text-xl font-bold text-navy-950">
                {displayedSub ? `${formatInr(monthlyCost)} / mo` : '₹0 / mo'}
              </p>
              <p className="text-xs text-navy-500">
                {displayedSub?.billingCycle === 'YEARLY'
                  ? `Billed annually at ${formatInr(displayedSub.amountInr)}/yr`
                  : displayedSub
                    ? 'Billed monthly in INR'
                    : 'No recurring charges'}
              </p>
            </div>

            <div className="surface-card p-5 space-y-2 sm:col-span-2 xl:col-span-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-navy-500">
                  Upcoming Renewal
                </span>
                <CalendarClock size={16} className="text-[var(--accent-lime-ink)]" />
              </div>
              <p className="text-xl font-bold text-navy-950">
                {displayedSub?.nextBillingDate
                  ? formatDate(displayedSub.nextBillingDate)
                  : displayedSub?.status === 'ACTIVE'
                    ? 'No auto-renewal'
                    : '—'}
              </p>
              <p className="text-xs text-navy-500">
                {displayedSub?.endDate
                  ? `Current term ends ${formatDate(displayedSub.endDate)}`
                  : displayedSub?.status === 'PENDING'
                    ? 'Awaiting verified payment before activation'
                    : 'Select a plan to establish a billing cycle'}
              </p>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7 surface-card p-6 space-y-5">
              <div className="flex items-center justify-between gap-3 border-b border-[rgba(17,28,51,0.08)] pb-4">
                <div className="flex items-center gap-2">
                  <Layers size={18} className="text-[var(--accent-lime-ink)]" />
                  <h2 className="text-lg font-bold text-navy-950">Subscription Details</h2>
                </div>
                {displayedSub && <Badge status={displayedSub.status} />}
              </div>

              {displayedSub ? (
                <div className="space-y-4">
                  <dl className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <dt className="text-xs text-navy-500">Plan Tier</dt>
                      <dd className="font-semibold text-navy-950 mt-0.5">
                        {displayedSub.plan?.name}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-navy-500">Billing Cycle</dt>
                      <dd className="font-semibold text-navy-950 mt-0.5">
                        {displayedSub.billingCycle}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-navy-500">Start Date</dt>
                      <dd className="font-medium text-navy-900 mt-0.5">
                        {formatDate(displayedSub.startDate, 'Pending activation')}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-navy-500">End / Expiry Date</dt>
                      <dd className="font-medium text-navy-900 mt-0.5">
                        {formatDate(displayedSub.endDate, 'Pending activation')}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-navy-500">Projects / Seats</dt>
                      <dd className="font-medium text-navy-900 mt-0.5">
                        {displayedSub.plan?.maxProjects} · {displayedSub.plan?.maxMembers}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-navy-500">Storage & Support</dt>
                      <dd className="font-medium text-navy-900 mt-0.5">
                        {displayedSub.plan?.storageGb} GB · {displayedSub.plan?.supportTier}
                      </dd>
                    </div>
                  </dl>

                  {displayedSub.status === 'PENDING' && (
                    <Alert
                      tone="warning"
                      message="This paid subscription order is PENDING and will activate only after verified payment completion."
                    />
                  )}
                </div>
              ) : (
                <div className="rounded-[10px] border border-dashed border-[rgba(17,28,51,0.18)] bg-[var(--bg-elevated)] p-6 text-center space-y-3">
                  <Sparkles size={22} className="mx-auto text-[var(--accent-lime-ink)]" />
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-navy-950">No subscription found yet</p>
                    <p className="text-xs text-navy-600 max-w-sm mx-auto">
                      Activate our free Starter plan or compare Professional and Business tiers to
                      get started.
                    </p>
                  </div>
                  <div className="flex flex-wrap justify-center gap-2 pt-1">
                    <Link to="/pricing" className="btn btn-primary btn-sm">
                      Explore Plans
                    </Link>
                    <Link to="/dashboard/subscription" className="btn btn-secondary btn-sm">
                      Setup Subscription
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <div className="lg:col-span-5 surface-card p-6 space-y-5">
              <div className="flex items-center justify-between gap-3 border-b border-[rgba(17,28,51,0.08)] pb-4">
                <div className="flex items-center gap-2">
                  <UserIcon size={18} className="text-[var(--accent-lime-ink)]" />
                  <h2 className="text-lg font-bold text-navy-950">Account Information</h2>
                </div>
                <Badge status={user?.status || 'ACTIVE'} />
              </div>

              <dl className="space-y-3 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-navy-500">Full Name</dt>
                  <dd className="font-semibold text-navy-950 text-right">{user?.fullName}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-navy-500">Email</dt>
                  <dd className="font-medium text-navy-900 text-right break-all">{user?.email}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-navy-500">Company</dt>
                  <dd className="font-medium text-navy-900 text-right">
                    {user?.company || 'Not specified'}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-navy-500">Job Title</dt>
                  <dd className="font-medium text-navy-900 text-right">
                    {user?.jobTitle || 'Not specified'}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-navy-500">Role</dt>
                  <dd className="font-medium text-navy-900 text-right">{user?.role || 'USER'}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-navy-500">Member Since</dt>
                  <dd className="font-medium text-navy-900 text-right">
                    {formatDate(user?.createdAt)}
                  </dd>
                </div>
              </dl>

              <Link to="/dashboard/profile" className="btn btn-secondary btn-full btn-sm">
                Update Profile
              </Link>
            </div>
          </div>

          <div className="surface-card p-6 space-y-4">
            <h2 className="text-base font-bold text-navy-950">Quick Actions</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Link
                to="/pricing"
                className="rounded-[10px] border border-[rgba(17,28,51,0.1)] bg-[var(--bg-elevated)] p-4 hover:border-navy-900 transition-colors"
              >
                <p className="text-sm font-bold text-navy-950">View Plans</p>
                <p className="text-xs text-navy-600 mt-1">Compare Starter, Pro, and Business</p>
              </Link>
              <Link
                to="/dashboard/subscription"
                className="rounded-[10px] border border-[rgba(17,28,51,0.1)] bg-[var(--bg-elevated)] p-4 hover:border-navy-900 transition-colors"
              >
                <p className="text-sm font-bold text-navy-950">Manage Subscription</p>
                <p className="text-xs text-navy-600 mt-1">Upgrade, downgrade, or cancel</p>
              </Link>
              <Link
                to="/dashboard/billing"
                className="rounded-[10px] border border-[rgba(17,28,51,0.1)] bg-[var(--bg-elevated)] p-4 hover:border-navy-900 transition-colors"
              >
                <p className="text-sm font-bold text-navy-950">Billing History</p>
                <p className="text-xs text-navy-600 mt-1">Review orders and payment status</p>
              </Link>
              <Link
                to="/dashboard/profile"
                className="rounded-[10px] border border-[rgba(17,28,51,0.1)] bg-[var(--bg-elevated)] p-4 hover:border-navy-900 transition-colors"
              >
                <p className="text-sm font-bold text-navy-950">Update Profile</p>
                <p className="text-xs text-navy-600 mt-1">Edit name, company, or password</p>
              </Link>
            </div>
          </div>

          <div className="surface-card p-6 space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-[rgba(17,28,51,0.08)] pb-3">
              <div className="flex items-center gap-2">
                <History size={18} className="text-[var(--accent-lime-ink)]" />
                <h2 className="text-lg font-bold text-navy-950">Recent Subscription Activity</h2>
              </div>
              <Link
                to="/dashboard/subscription"
                className="text-xs font-semibold text-navy-700 hover:text-navy-950 underline underline-offset-4"
              >
                View full history
              </Link>
            </div>

            {recentHistory.length === 0 ? (
              <p className="text-sm text-navy-500 py-3">
                No subscription activity recorded yet. Activity appears here when you create,
                upgrade, downgrade, or cancel a plan.
              </p>
            ) : (
              <ul className="divide-y divide-[rgba(17,28,51,0.08)]">
                {recentHistory.map((item) => (
                  <li
                    key={item.id}
                    className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                  >
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge status={item.toStatus} />
                        <span className="text-sm font-semibold text-navy-950">
                          {item.action} · {item.fromPlanCode ? `${item.fromPlanCode} → ` : ''}
                          {item.toPlanCode} ({item.billingCycle})
                        </span>
                      </div>
                      {item.note && <p className="text-xs text-navy-600">{item.note}</p>}
                    </div>
                    <span className="text-xs text-navy-500 shrink-0">
                      {formatDate(item.effectiveDate)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  );
}
