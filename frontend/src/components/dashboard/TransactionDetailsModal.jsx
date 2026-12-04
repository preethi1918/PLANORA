import { X } from 'lucide-react';
import Alert from '../ui/Alert.jsx';
import Badge from '../ui/Badge.jsx';
import Spinner from '../ui/Spinner.jsx';
import { formatInr } from '../../utils/pricing.js';
import { formatDateTime } from '../../utils/format.js';

export default function TransactionDetailsModal({
  open,
  payment,
  loading = false,
  error = '',
  onClose,
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/50 px-4 py-6 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-details-title"
    >
      <div className="surface-card w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-lg">
        <div className="flex items-start justify-between gap-3 border-b border-[rgba(17,28,51,0.08)] pb-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-navy-500">
              Payment Transaction
            </p>
            <h2 id="tx-details-title" className="text-xl font-bold text-navy-950 mt-0.5">
              {payment ? payment.transactionId : 'Transaction Details'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close transaction details"
            className="rounded p-1.5 text-navy-500 hover:bg-[var(--bg-subtle)] hover:text-navy-900"
          >
            <X size={18} />
          </button>
        </div>

        {loading ? (
          <div className="py-8 flex justify-center">
            <Spinner label="Loading transaction details..." />
          </div>
        ) : error ? (
          <Alert tone="error" message={error} />
        ) : payment ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-navy-950">
                  {payment.planName} ({payment.billingCycle})
                </p>
                <p className="text-xs text-navy-500">
                  Subscription #{payment.subscriptionId}
                </p>
              </div>
              <Badge status={payment.status} />
            </div>

            <dl className="grid grid-cols-2 gap-4 rounded-[10px] border border-[rgba(17,28,51,0.1)] bg-[var(--bg-elevated)] p-4 text-sm">
              <div>
                <dt className="text-xs text-navy-500">Amount</dt>
                <dd className="font-bold text-navy-950 mt-0.5">
                  {formatInr(payment.amountInr)} {payment.currency}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-navy-500">Payment Method</dt>
                <dd className="font-medium text-navy-900 mt-0.5">
                  {payment.paymentMethod || 'Not recorded'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-navy-500">Order ID</dt>
                <dd className="font-mono text-xs text-navy-900 mt-0.5 break-all">
                  {payment.gatewayOrderId}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-navy-500">Gateway Payment ID</dt>
                <dd className="font-mono text-xs text-navy-900 mt-0.5 break-all">
                  {payment.gatewayPaymentId || 'Pending verification'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-navy-500">Gateway Mode</dt>
                <dd className="font-medium text-navy-900 mt-0.5">{payment.providerMode}</dd>
              </div>
              <div>
                <dt className="text-xs text-navy-500">Payment Date</dt>
                <dd className="font-medium text-navy-900 mt-0.5">
                  {formatDateTime(payment.paidAt || payment.createdAt)}
                </dd>
              </div>
            </dl>

            {payment.failureReason && (
              <Alert tone="error" title="Failure / Cancellation Note" message={payment.failureReason} />
            )}

            <div className="flex justify-end pt-2 border-t border-[rgba(17,28,51,0.08)]">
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
