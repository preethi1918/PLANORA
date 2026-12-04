import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CreditCard, RefreshCw } from 'lucide-react';
import { subscriptionService } from '../../services/subscriptionService.js';
import { formatInr } from '../../utils/pricing.js';
import { formatDateTime } from '../../utils/format.js';
import Alert from '../../components/ui/Alert.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Spinner from '../../components/ui/Spinner.jsx';

export default function BillingHistoryPage() {
  const [subscriptions, setSubscriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadBilling = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await subscriptionService.getMySubscriptions();
      setSubscriptions(data?.subscriptions || []);
    } catch (err) {
      setError(err.message || 'Unable to load subscription billing records.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBilling();
  }, [loadBilling]);

  return (
    <div className="space-y-6">
      <div className="surface-card p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-950">Billing History</h1>
          <p className="text-sm text-navy-600">
            Subscription orders and payment gateway settlement tracking.
          </p>
        </div>
        <Link to="/dashboard/subscription" className="btn btn-secondary btn-sm">
          Manage Subscription
        </Link>
      </div>

      <Alert
        tone="info"
        title="Payment transactions & downloadable PDF invoices pending gateway module"
        message="Backend payment transaction endpoints (/api/payments/my and /api/invoices/my) are scheduled for the next backend payment stage. Your live subscription orders from /api/subscriptions/my are shown below."
      />

      {loading ? (
        <div className="surface-card p-10 flex items-center justify-center">
          <Spinner label="Loading subscription orders..." />
        </div>
      ) : error ? (
        <div className="surface-card p-6 space-y-4">
          <Alert tone="error" message={error} />
          <button type="button" onClick={loadBilling} className="btn btn-secondary btn-sm">
            <RefreshCw size={14} />
            Retry
          </button>
        </div>
      ) : subscriptions.length === 0 ? (
        <div className="surface-card p-8 text-center space-y-3">
          <CreditCard size={24} className="mx-auto text-navy-400" />
          <p className="text-sm font-bold text-navy-950">No subscription orders yet</p>
          <p className="text-xs text-navy-600">
            Once you create a subscription order, its billing summary will appear here.
          </p>
        </div>
      ) : (
        <div className="surface-card p-6 overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-[rgba(17,28,51,0.1)] text-xs uppercase text-navy-500">
                <th className="py-2.5 pr-4">Order</th>
                <th className="py-2.5 pr-4">Plan</th>
                <th className="py-2.5 pr-4">Cycle</th>
                <th className="py-2.5 pr-4">Amount</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[rgba(17,28,51,0.06)]">
              {subscriptions.map((sub) => (
                <tr key={sub.id}>
                  <td className="py-3 pr-4 font-medium text-navy-900">SUB-{sub.id}</td>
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
  );
}
