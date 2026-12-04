import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, RefreshCw } from 'lucide-react';
import { subscriptionService } from '../../services/subscriptionService.js';
import { planService } from '../../services/planService.js';
import { formatInr } from '../../utils/pricing.js';
import { formatDate, formatDateTime } from '../../utils/format.js';
import Alert from '../../components/ui/Alert.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Spinner from '../../components/ui/Spinner.jsx';

export default function MySubscriptionPage() {
  const [overview, setOverview] = useState(null);
  const [plans, setPlans] = useState([]);
  const [billingCycle, setBillingCycle] = useState('MONTHLY');
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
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
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const activeSub = overview?.activeSubscription || null;
  const subscriptions = overview?.subscriptions || [];
  const history = overview?.history || [];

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
    setActionLoading(true);
    setFeedback(null);
    try {
      if (!activeSub) {
        const created = await subscriptionService.createSubscription({
          planId: targetPlan.id,
          billingCycle,
        });
        setFeedback({
          tone: created.status === 'ACTIVE' ? 'success' : 'info',
          message:
            created.status === 'ACTIVE'
              ? `${targetPlan.name} plan activated.`
              : `Order #${created.id} created in PENDING status. Payment verification is required to activate paid plans.`,
        });
      } else if (
        targetPlan.monthlyPriceInr > activeSub.plan.monthlyPriceInr ||
        (targetPlan.id === activeSub.plan.id &&
          activeSub.billingCycle === 'MONTHLY' &&
          billingCycle === 'YEARLY' &&
          targetPlan.monthlyPriceInr > 0)
      ) {
        const upgraded = await subscriptionService.upgradeSubscription(activeSub.id, {
          targetPlanId: targetPlan.id,
          billingCycle,
        });
        setFeedback({
          tone: 'info',
          message: `Upgrade order #${upgraded.id} (${targetPlan.name}) created in PENDING status awaiting payment verification.`,
        });
      } else {
        await subscriptionService.downgradeSubscription(activeSub.id, {
          targetPlanId: targetPlan.id,
          billingCycle,
        });
        setFeedback({
          tone: 'success',
          message: `Subscription downgraded to ${targetPlan.name}.`,
        });
      }
      await loadData();
    } catch (err) {
      setFeedback({ tone: 'error', message: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancel = async () => {
    if (!activeSub) return;
    setActionLoading(true);
    setFeedback(null);
    try {
      await subscriptionService.cancelSubscription(activeSub.id);
      setFeedback({ tone: 'success', message: 'Subscription cancelled.' });
      await loadData();
    } catch (err) {
      setFeedback({ tone: 'error', message: err.message });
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
        <Alert tone="error" title="Failed to load subscription" message={error} />
        <button type="button" onClick={loadData} className="btn btn-secondary btn-sm">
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
          <h1 className="text-2xl font-bold text-navy-950">My Subscription</h1>
          <p className="text-sm text-navy-600">
            Inspect your active plan, initiate upgrades or downgrades, and review subscription
            history.
          </p>
        </div>
        <Link to="/pricing" className="btn btn-secondary btn-sm">
          Compare Plans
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

      <div className="surface-card p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[rgba(17,28,51,0.08)] pb-4">
          <div>
            <h2 className="text-lg font-bold text-navy-950">
              {activeSub ? `${activeSub.plan.name} Plan` : 'No Active Subscription'}
            </h2>
            <p className="text-xs text-navy-500 mt-0.5">
              {activeSub
                ? `${activeSub.billingCycle} · ${formatInr(activeSub.amountInr)}`
                : 'Select a plan below to subscribe.'}
            </p>
          </div>
          {activeSub && (
            <div className="flex items-center gap-2.5">
              <Badge status={activeSub.status} />
              <button
                type="button"
                disabled={actionLoading}
                onClick={handleCancel}
                className="btn btn-danger btn-sm"
              >
                Cancel Subscription
              </button>
            </div>
          )}
        </div>

        {activeSub && (
          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
            <div>
              <dt className="text-xs text-navy-500">Start Date</dt>
              <dd className="font-semibold text-navy-950 mt-0.5">{formatDate(activeSub.startDate)}</dd>
            </div>
            <div>
              <dt className="text-xs text-navy-500">Renewal / Expiry</dt>
              <dd className="font-semibold text-navy-950 mt-0.5">
                {formatDate(activeSub.nextBillingDate || activeSub.endDate)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-navy-500">Auto-Renew</dt>
              <dd className="font-semibold text-navy-950 mt-0.5">
                {activeSub.autoRenew ? 'Enabled' : 'Disabled'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-navy-500">Storage</dt>
              <dd className="font-semibold text-navy-950 mt-0.5">{activeSub.plan.storageGb} GB</dd>
            </div>
          </dl>
        )}

        <div className="pt-2 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-bold text-navy-950">Available Plans</h3>
            <div className="inline-flex rounded-full border border-[rgba(17,28,51,0.13)] bg-[var(--bg-subtle)] p-1">
              {['MONTHLY', 'YEARLY'].map((cycle) => (
                <button
                  key={cycle}
                  type="button"
                  onClick={() => setBillingCycle(cycle)}
                  className={`rounded-full px-3.5 py-1 text-xs font-semibold transition-colors ${
                    billingCycle === cycle ? 'bg-white text-navy-950 shadow-xs' : 'text-navy-600'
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
                    <p className="text-lg font-extrabold text-navy-950 mt-2">
                      {formatInr(price)}{' '}
                      <span className="text-xs font-medium text-navy-500">
                        /{billingCycle === 'YEARLY' ? 'yr' : 'mo'}
                      </span>
                    </p>
                    <p className="text-xs text-navy-600 mt-1">{plan.maxProjects} · {plan.storageGb} GB</p>
                  </div>

                  <button
                    type="button"
                    disabled={isCurrent || actionLoading}
                    onClick={() =>
                      !activeSub && isStarter
                        ? handleActivateStarter(plan)
                        : handlePlanChange(plan)
                    }
                    className={`btn btn-sm btn-full ${
                      isCurrent ? 'btn-secondary' : isUpgrade || !activeSub ? 'btn-primary' : 'btn-secondary'
                    }`}
                  >
                    {isCurrent
                      ? 'Current Plan'
                      : !activeSub
                        ? isStarter
                          ? 'Activate Starter'
                          : 'Create Order'
                        : isUpgrade
                          ? 'Upgrade'
                          : 'Downgrade'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="surface-card p-6 space-y-4">
        <h2 className="text-lg font-bold text-navy-950">Subscription Records ({subscriptions.length})</h2>
        {subscriptions.length === 0 ? (
          <p className="text-sm text-navy-500">No subscription records found for your account.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-[rgba(17,28,51,0.1)] text-xs uppercase text-navy-500">
                  <th className="py-2.5 pr-4">ID</th>
                  <th className="py-2.5 pr-4">Plan</th>
                  <th className="py-2.5 pr-4">Cycle</th>
                  <th className="py-2.5 pr-4">Amount</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(17,28,51,0.06)]">
                {subscriptions.map((sub) => (
                  <tr key={sub.id}>
                    <td className="py-3 pr-4 font-medium text-navy-900">#{sub.id}</td>
                    <td className="py-3 pr-4 font-semibold text-navy-950">{sub.plan?.name}</td>
                    <td className="py-3 pr-4 text-navy-600">{sub.billingCycle}</td>
                    <td className="py-3 pr-4 font-medium text-navy-900">{formatInr(sub.amountInr)}</td>
                    <td className="py-3 pr-4">
                      <Badge status={sub.status} />
                    </td>
                    <td className="py-3 text-navy-500">{formatDateTime(sub.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {history.length > 0 && (
        <div className="surface-card p-6 space-y-3">
          <h2 className="text-lg font-bold text-navy-950">Change History</h2>
          <ul className="divide-y divide-[rgba(17,28,51,0.08)]">
            {history.map((h) => (
              <li key={h.id} className="py-3 flex flex-wrap justify-between gap-2 text-sm">
                <div>
                  <span className="font-semibold text-navy-950">{h.action}</span>{' '}
                  <span className="text-navy-600">
                    ({h.fromPlanCode ? `${h.fromPlanCode} → ` : ''}
                    {h.toPlanCode})
                  </span>
                  {h.note && <p className="text-xs text-navy-500 mt-0.5">{h.note}</p>}
                </div>
                <span className="text-xs text-navy-500">{formatDateTime(h.effectiveDate)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
