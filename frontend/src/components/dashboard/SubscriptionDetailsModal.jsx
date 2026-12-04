import { Check, X } from 'lucide-react';
import Badge from '../ui/Badge.jsx';
import Spinner from '../ui/Spinner.jsx';
import Alert from '../ui/Alert.jsx';
import { formatInr } from '../../utils/pricing.js';
import { formatDate, formatDateTime } from '../../utils/format.js';

export default function SubscriptionDetailsModal({
  open,
  subscription,
  loading = false,
  error = '',
  onClose,
  onRequestCancel,
}) {
  if (!open) return null;

  const canCancel =
    subscription &&
    (subscription.status === 'ACTIVE' || subscription.status === 'PENDING');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/50 px-4 py-6 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sub-details-title"
    >
      <div className="surface-card w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 sm:p-7 space-y-5 shadow-lg">
        <div className="flex items-start justify-between gap-3 border-b border-[rgba(17,28,51,0.08)] pb-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-navy-500">
              Subscription Details
            </p>
            <h2 id="sub-details-title" className="text-xl font-bold text-navy-950 mt-0.5">
              {subscription ? `${subscription.plan?.name} Plan (#${subscription.id})` : 'Loading...'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close subscription details"
            className="rounded p-1.5 text-navy-500 hover:bg-[var(--bg-subtle)] hover:text-navy-900"
          >
            <X size={18} />
          </button>
        </div>

        {loading ? (
          <div className="py-8 flex justify-center">
            <Spinner label="Loading subscription details..." />
          </div>
        ) : error ? (
          <Alert tone="error" message={error} />
        ) : subscription ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-navy-600">{subscription.plan?.description}</p>
              <Badge status={subscription.status} />
            </div>

            <dl className="grid grid-cols-2 gap-4 rounded-[10px] border border-[rgba(17,28,51,0.1)] bg-[var(--bg-elevated)] p-4 text-sm">
              <div>
                <dt className="text-xs text-navy-500">Billing Cycle</dt>
                <dd className="font-semibold text-navy-950 mt-0.5">{subscription.billingCycle}</dd>
              </div>
              <div>
                <dt className="text-xs text-navy-500">Amount</dt>
                <dd className="font-semibold text-navy-950 mt-0.5">
                  {formatInr(subscription.amountInr)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-navy-500">Start Date</dt>
                <dd className="font-medium text-navy-900 mt-0.5">
                  {formatDate(subscription.startDate, 'Pending activation')}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-navy-500">End / Expiry Date</dt>
                <dd className="font-medium text-navy-900 mt-0.5">
                  {formatDate(subscription.endDate, 'Pending activation')}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-navy-500">Next Renewal Date</dt>
                <dd className="font-medium text-navy-900 mt-0.5">
                  {subscription.nextBillingDate
                    ? formatDate(subscription.nextBillingDate)
                    : 'Not applicable'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-navy-500">Auto-Renew</dt>
                <dd className="font-medium text-navy-900 mt-0.5">
                  {subscription.autoRenew ? 'Enabled' : 'Disabled'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-navy-500">Created At</dt>
                <dd className="font-medium text-navy-900 mt-0.5">
                  {formatDateTime(subscription.createdAt)}
                </dd>
              </div>
              {subscription.cancelledAt && (
                <div>
                  <dt className="text-xs text-navy-500">Cancelled At</dt>
                  <dd className="font-medium text-navy-900 mt-0.5">
                    {formatDateTime(subscription.cancelledAt)}
                  </dd>
                </div>
              )}
            </dl>

            {Array.isArray(subscription.plan?.features) && subscription.plan.features.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-navy-500">
                  Included Capabilities
                </h3>
                <ul className="grid sm:grid-cols-2 gap-2 text-sm text-navy-800">
                  {subscription.plan.features.map((feature) => (
                    <li key={feature} className="flex items-center gap-2">
                      <Check size={15} className="text-[var(--accent-lime-ink)] shrink-0" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {subscription.status === 'PENDING' && (
              <Alert
                tone="warning"
                message="This subscription is awaiting verified payment and will not activate until payment confirmation completes."
              />
            )}

            <div className="flex flex-wrap justify-end gap-2.5 pt-3 border-t border-[rgba(17,28,51,0.08)]">
              {canCancel && onRequestCancel && (
                <button
                  type="button"
                  onClick={() => onRequestCancel(subscription)}
                  className="btn btn-danger btn-sm"
                >
                  Cancel Subscription
                </button>
              )}
              <button type="button" onClick={onClose} className="btn btn-secondary btn-sm">
                Close
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
