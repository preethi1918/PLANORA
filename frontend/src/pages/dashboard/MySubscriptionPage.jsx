import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, CreditCard, Eye, History, Layers, RefreshCw } from 'lucide-react';
import { subscriptionService } from '../../services/subscriptionService.js';
import { planService } from '../../services/planService.js';
import { formatInr } from '../../utils/pricing.js';
import { formatDate, formatDateTime } from '../../utils/format.js';
import Alert from '../../components/ui/Alert.jsx';
import Badge from '../../components/ui/Badge.jsx';
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx';
import Spinner from '../../components/ui/Spinner.jsx';
import SubscriptionDetailsModal from '../../components/dashboard/SubscriptionDetailsModal.jsx';
import CheckoutModal from '../../components/payment/CheckoutModal.jsx';

const STATUS_FILTERS = ['ALL', 'ACTIVE', 'PENDING', 'CANCELLED', 'EXPIRED'];

export default function MySubscriptionPage() {
  const [overview, setOverview] = useState(null);
  const [plans, setPlans] = useState([]);
  const [billingCycle, setBillingCycle] = useState('MONTHLY');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState(null);

  // Details modal state (uses GET /api/subscriptions/{id})
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState('');
  const [selectedDetails, setSelectedDetails] = useState(null);

  // Cancellation confirmation dialog state
  const [cancelTarget, setCancelTarget] = useState(null);

  // Razorpay checkout modal state
  const [checkoutTarget, setCheckoutTarget] = useState(null);

  const loadData = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setLoading(true);
    }
    setError('');
    try {
      const [subData, planList] = await Promise.all([
        subscriptionService.getMySubscriptions(),
        planService.getPlans(),
      ]);
      setOverview(subData);
      setPlans(planList);
    } catch (err) {
      setError(err.message || 'Unable to load subscription details.');
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const activeSub = overview?.activeSubscription || null;
  const subscriptions = overview?.subscriptions || [];
  const history = overview?.history || [];

  const filteredSubscriptions = useMemo(() => {
    if (statusFilter === 'ALL') return subscriptions;
    return subscriptions.filter((s) => s.status === statusFilter);
  }, [subscriptions, statusFilter]);

  const handleOpenDetails = async (subId) => {
    setDetailsOpen(true);
    setDetailsLoading(true);
    setDetailsError('');
    setSelectedDetails(null);
    try {
      const fresh = await subscriptionService.getById(subId);
      setSelectedDetails(fresh);
    } catch (err) {
      setDetailsError(err.message || 'Unable to load subscription details.');
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleActivateStarter = async (starterPlan) => {
    setActionLoading(true);
    setFeedback(null);
    try {
      await subscriptionService.createSubscription({
        planId: starterPlan.id,
        billingCycle,
      });
      setFeedback({ tone: 'success', message: 'Starter plan activated.' });
      await loadData();
    } catch (err) {
      setFeedback({ tone: 'error', message: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  const handlePlanChange = async (targetPlan) => {
    setFeedback(null);

    if (!activeSub) {
      if (targetPlan.monthlyPriceInr === 0) {
        await handleActivateStarter(targetPlan);
        return;
      }
      setCheckoutTarget({
        plan: targetPlan,
        billingCycle,
        subscriptionId: null,
      });
      return;
    }

    const isUpgrade =
      targetPlan.monthlyPriceInr > activeSub.plan.monthlyPriceInr ||
      (targetPlan.id === activeSub.plan.id &&
        activeSub.billingCycle === 'MONTHLY' &&
        billingCycle === 'YEARLY' &&
        targetPlan.monthlyPriceInr > 0);

    setActionLoading(true);
    try {
      if (isUpgrade) {
        const pendingUpgrade = await subscriptionService.upgradeSubscription(activeSub.id, {
          targetPlanId: targetPlan.id,
          billingCycle,
        });
        setCheckoutTarget({
          plan: targetPlan,
          billingCycle,
          subscriptionId: pendingUpgrade.id,
        });
        await loadData({ silent: true });
      } else {
        await subscriptionService.downgradeSubscription(activeSub.id, {
          targetPlanId: targetPlan.id,
          billingCycle,
        });
        setFeedback({
          tone: 'success',
          message: `Subscription downgraded to ${targetPlan.name}.`,
        });
        await loadData();
      }
    } catch (err) {
      setFeedback({ tone: 'error', message: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  const handleCheckoutSuccess = async (result) => {
    setFeedback({
      tone: 'success',
      message: `Payment verified! ${result?.subscription?.plan?.name || 'Your'} subscription is now ACTIVE (Invoice ${result?.invoice?.invoiceNumber || ''}).`,
    });
    await loadData({ silent: true });
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setActionLoading(true);
    setFeedback(null);
    try {
      await subscriptionService.cancelSubscription(cancelTarget.id);
      setFeedback({
        tone: 'success',
        message: `Subscription #${cancelTarget.id} (${cancelTarget.plan?.name}) has been cancelled.`,
      });
      setCancelTarget(null);
      setDetailsOpen(false);
      await loadData();
    } catch (err) {
      setFeedback({ tone: 'error', message: err.message });
      setCancelTarget(null);
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="surface-card p-10 flex items-center justify-center">
        <Spinner label="Loading subscription management..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="surface-card p-6 space-y-4">
        <Alert tone="error" title="Failed to load subscriptions" message={error} />
        <button type="button" onClick={() => loadData()} className="btn btn-secondary btn-sm">
          <RefreshCw size={14} />
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="surface-card p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-950">Subscription Management</h1>
          <p className="text-sm text-navy-600">
            View all your subscriptions, inspect plan details, upgrade or downgrade, and complete
            verified test payments.
          </p>
        </div>
        <Link to="/pricing" className="btn btn-secondary btn-sm">
          View Pricing Page
          <ArrowUpRight size={14} />
        </Link>
      </div>

      {feedback && (
        <Alert
          tone={feedback.tone}
          message={feedback.message}
          onClose={() => setFeedback(null)}
        />
      )}

      {/* Active Subscription Summary or Empty Guidance */}
      <div className="surface-card p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[rgba(17,28,51,0.08)] pb-4">
          <div className="space-y-1 max-w-xl">
            <div className="flex items-center gap-2.5">
              <h2 className="text-lg font-bold text-navy-950">
                {activeSub ? `${activeSub.plan.name} Plan` : 'No Active Subscription'}
              </h2>
              {activeSub && <Badge status={activeSub.status} />}
            </div>
            <p className="text-sm text-navy-600">
              {activeSub
                ? activeSub.plan.description
                : 'You do not currently have an active plan. Choose a plan below or compare features on the Pricing page.'}
            </p>
          </div>

          {activeSub ? (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleOpenDetails(activeSub.id)}
                className="btn btn-secondary btn-sm"
              >
                <Eye size={14} />
                View Details
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => setCancelTarget(activeSub)}
                className="btn btn-danger btn-sm"
              >
                Cancel Subscription
              </button>
            </div>
          ) : (
            <Link to="/pricing" className="btn btn-primary btn-sm">
              Explore Pricing Plans
            </Link>
          )}
        </div>

        {activeSub && (
          <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 text-sm">
            <div>
              <dt className="text-xs text-navy-500">Billing Cycle</dt>
              <dd className="font-semibold text-navy-950 mt-0.5">{activeSub.billingCycle}</dd>
            </div>
            <div>
              <dt className="text-xs text-navy-500">Amount</dt>
              <dd className="font-semibold text-navy-950 mt-0.5">
                {formatInr(activeSub.amountInr)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-navy-500">Start Date</dt>
              <dd className="font-medium text-navy-900 mt-0.5">
                {formatDate(activeSub.startDate)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-navy-500">End Date</dt>
              <dd className="font-medium text-navy-900 mt-0.5">{formatDate(activeSub.endDate)}</dd>
            </div>
            <div>
              <dt className="text-xs text-navy-500">Next Renewal</dt>
              <dd className="font-medium text-navy-900 mt-0.5">
                {activeSub.nextBillingDate
                  ? formatDate(activeSub.nextBillingDate)
                  : 'No auto-renewal'}
              </dd>
            </div>
          </dl>
        )}

        {/* Upgrade / Downgrade / Subscribe Plan Selector */}
        {plans.length > 0 && (
          <div className="pt-2 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-navy-950">
                {activeSub ? 'Upgrade or Downgrade Plan' : 'Choose a Plan'}
              </h3>
              <div className="inline-flex rounded-full border border-[rgba(17,28,51,0.13)] bg-[var(--bg-subtle)] p-1">
                {['MONTHLY', 'YEARLY'].map((cycle) => (
                  <button
                    key={cycle}
                    type="button"
                    onClick={() => setBillingCycle(cycle)}
                    className={`rounded-full px-3.5 py-1 text-xs font-semibold transition-colors ${
                      billingCycle === cycle
                        ? 'bg-white text-navy-950 shadow-xs'
                        : 'text-navy-600'
                    }`}
                  >
                    {cycle === 'MONTHLY' ? 'Monthly' : 'Yearly (Save 25%)'}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {plans.map((plan) => {
                const isCurrent =
                  activeSub &&
                  activeSub.plan.id === plan.id &&
                  (activeSub.billingCycle === billingCycle || plan.monthlyPriceInr === 0);
                const price =
                  billingCycle === 'YEARLY' ? plan.yearlyTotalInr : plan.monthlyPriceInr;
                const isStarter = plan.monthlyPriceInr === 0;
                const isUpgrade =
                  activeSub &&
                  (plan.monthlyPriceInr > activeSub.plan.monthlyPriceInr ||
                    (plan.id === activeSub.plan.id &&
                      activeSub.billingCycle === 'MONTHLY' &&
                      billingCycle === 'YEARLY'));

                return (
                  <div
                    key={plan.id}
                    className="rounded-[12px] border border-[rgba(17,28,51,0.12)] bg-[var(--bg-elevated)] p-4 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-bold text-navy-950">{plan.name}</p>
                        {isCurrent && <Badge status="ACTIVE">Current</Badge>}
                      </div>
                      <p className="text-xs text-navy-600 mt-1 line-clamp-2">{plan.description}</p>
                      <p className="text-lg font-extrabold text-navy-950 mt-2">
                        {formatInr(price)}{' '}
                        <span className="text-xs font-medium text-navy-500">
                          /{billingCycle === 'YEARLY' ? 'yr' : 'mo'}
                        </span>
                      </p>
                      <p className="text-xs text-navy-500 mt-1">
                        {plan.maxProjects} · {plan.storageGb} GB
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={isCurrent || actionLoading}
                      onClick={() => handlePlanChange(plan)}
                      className={`btn btn-sm btn-full ${
                        isCurrent
                          ? 'btn-secondary'
                          : isUpgrade || !activeSub
                            ? 'btn-primary'
                            : 'btn-secondary'
                      }`}
                    >
                      {isCurrent
                        ? 'Current Plan'
                        : !activeSub
                          ? isStarter
                            ? 'Activate Starter'
                            : 'Subscribe & Pay'
                          : isUpgrade
                            ? 'Upgrade & Pay'
                            : 'Downgrade'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* All User Subscriptions List */}
      <div className="surface-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Layers size={18} className="text-[var(--accent-lime-ink)]" />
            <h2 className="text-lg font-bold text-navy-950">
              Your Subscriptions ({subscriptions.length})
            </h2>
          </div>
          {subscriptions.length > 0 && (
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by status">
              {STATUS_FILTERS.map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold border transition-colors ${
                    statusFilter === status
                      ? 'bg-navy-900 text-white border-navy-900'
                      : 'bg-white text-navy-600 border-[rgba(17,28,51,0.13)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          )}
        </div>

        {subscriptions.length === 0 ? (
          <div className="rounded-[10px] border border-dashed border-[rgba(17,28,51,0.18)] bg-[var(--bg-elevated)] p-6 text-center space-y-3">
            <p className="text-sm font-bold text-navy-950">You have no subscriptions yet</p>
            <p className="text-xs text-navy-600 max-w-md mx-auto">
              Visit the Pricing page to compare Starter, Professional, and Business plans and create
              your first subscription.
            </p>
            <Link to="/pricing" className="btn btn-primary btn-sm">
              Go to Pricing Page
            </Link>
          </div>
        ) : filteredSubscriptions.length === 0 ? (
          <p className="text-sm text-navy-500 py-3">
            No subscriptions match the <strong>{statusFilter}</strong> status filter.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse min-w-[740px]">
              <thead>
                <tr className="border-b border-[rgba(17,28,51,0.1)] text-xs uppercase text-navy-500">
                  <th className="py-2.5 pr-4">Plan</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 pr-4">Cycle</th>
                  <th className="py-2.5 pr-4">Amount</th>
                  <th className="py-2.5 pr-4">Start / End</th>
                  <th className="py-2.5 pr-4">Next Renewal</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(17,28,51,0.06)]">
                {filteredSubscriptions.map((sub) => (
                  <tr key={sub.id}>
                    <td className="py-3.5 pr-4">
                      <p className="font-semibold text-navy-950">{sub.plan?.name}</p>
                      <p className="text-xs text-navy-500 max-w-[220px] truncate">
                        {sub.plan?.description}
                      </p>
                    </td>
                    <td className="py-3.5 pr-4">
                      <Badge status={sub.status} />
                    </td>
                    <td className="py-3.5 pr-4 text-navy-700">{sub.billingCycle}</td>
                    <td className="py-3.5 pr-4 font-semibold text-navy-950">
                      {formatInr(sub.amountInr)}
                    </td>
                    <td className="py-3.5 pr-4 text-xs text-navy-600">
                      <div>Start: {formatDate(sub.startDate, 'Pending')}</div>
                      <div>End: {formatDate(sub.endDate, 'Pending')}</div>
                    </td>
                    <td className="py-3.5 pr-4 text-xs text-navy-600">
                      {sub.nextBillingDate ? formatDate(sub.nextBillingDate) : '—'}
                    </td>
                    <td className="py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        {sub.status === 'PENDING' && sub.amountInr > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              setCheckoutTarget({
                                plan: sub.plan,
                                billingCycle: sub.billingCycle,
                                subscriptionId: sub.id,
                              })
                            }
                            className="btn btn-accent btn-sm"
                          >
                            <CreditCard size={13} />
                            Pay Now
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleOpenDetails(sub.id)}
                          className="btn btn-secondary btn-sm"
                        >
                          View Details
                        </button>
                        {(sub.status === 'ACTIVE' || sub.status === 'PENDING') && (
                          <button
                            type="button"
                            disabled={actionLoading}
                            onClick={() => setCancelTarget(sub)}
                            className="btn btn-danger btn-sm"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Subscription Change History */}
      <div className="surface-card p-6 space-y-3">
        <div className="flex items-center gap-2 border-b border-[rgba(17,28,51,0.08)] pb-3">
          <History size={18} className="text-[var(--accent-lime-ink)]" />
          <h2 className="text-lg font-bold text-navy-950">Subscription History</h2>
        </div>
        {history.length === 0 ? (
          <p className="text-sm text-navy-500 py-2">
            No subscription change history recorded yet.
          </p>
        ) : (
          <ul className="divide-y divide-[rgba(17,28,51,0.08)]">
            {history.map((h) => (
              <li key={h.id} className="py-3 flex flex-wrap justify-between gap-2 text-sm">
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge status={h.toStatus} />
                    <span className="font-semibold text-navy-950">{h.action}</span>
                    <span className="text-navy-600">
                      {h.fromPlanCode ? `${h.fromPlanCode} → ` : ''}
                      {h.toPlanCode} ({h.billingCycle})
                    </span>
                  </div>
                  {h.note && <p className="text-xs text-navy-500">{h.note}</p>}
                </div>
                <span className="text-xs text-navy-500">{formatDateTime(h.effectiveDate)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <SubscriptionDetailsModal
        open={detailsOpen}
        subscription={selectedDetails}
        loading={detailsLoading}
        error={detailsError}
        onClose={() => setDetailsOpen(false)}
        onRequestCancel={(sub) => setCancelTarget(sub)}
      />

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Confirm Subscription Cancellation"
        message={
          cancelTarget
            ? `Are you sure you want to cancel your ${cancelTarget.plan?.name} (${cancelTarget.billingCycle}) subscription (#${cancelTarget.id})? Automatic renewal will be disabled immediately.`
            : ''
        }
        confirmLabel="Confirm Cancellation"
        cancelLabel="Keep Subscription"
        loading={actionLoading}
        onConfirm={handleConfirmCancel}
        onCancel={() => setCancelTarget(null)}
      />

      <CheckoutModal
        open={Boolean(checkoutTarget)}
        plan={checkoutTarget?.plan}
        billingCycle={checkoutTarget?.billingCycle}
        subscriptionId={checkoutTarget?.subscriptionId}
        onClose={() => setCheckoutTarget(null)}
        onSuccess={handleCheckoutSuccess}
      />
    </div>
  );
}
