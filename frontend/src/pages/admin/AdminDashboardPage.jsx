import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  CreditCard,
  IndianRupee,
  Layers,
  RefreshCw,
  Users,
} from 'lucide-react';
import { adminService } from '../../services/adminService.js';
import { formatInr } from '../../utils/pricing.js';
import { formatDateTime } from '../../utils/format.js';
import Alert from '../../components/ui/Alert.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Spinner from '../../components/ui/Spinner.jsx';

export default function AdminDashboardPage() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminService.getDashboard();
      setSummary(data);
    } catch (err) {
      setError(err.message || 'Unable to load admin platform metrics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) {
    return (
      <div className="surface-card p-10 flex items-center justify-center">
        <Spinner label="Loading platform telemetry..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="surface-card p-6 space-y-4">
        <Alert tone="error" title="Admin telemetry unavailable" message={error} />
        <button type="button" onClick={loadDashboard} className="btn btn-secondary btn-sm">
          <RefreshCw size={14} />
          Retry
        </button>
      </div>
    );
  }

  const recentTransactions = summary?.recentTransactions || [];

  return (
    <div className="space-y-6">
      <div className="surface-card p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent-lime-ink)]">
            Administration Overview
          </p>
          <h1 className="text-2xl font-bold text-navy-950 mt-0.5">Planora Control Center</h1>
          <p className="text-sm text-navy-600 mt-1">
            Real-time customer growth, recurring subscription health, and verified payment volume.
          </p>
        </div>
        <button type="button" onClick={loadDashboard} className="btn btn-secondary btn-sm self-start">
          <RefreshCw size={14} />
          Refresh Metrics
        </button>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="surface-card p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-navy-500">
            <span>Total Users</span>
            <Users size={16} className="text-[var(--accent-lime-ink)]" />
          </div>
          <p className="text-3xl font-extrabold text-navy-950">{summary?.totalUsers ?? 0}</p>
          <p className="text-xs text-navy-500">
            {summary?.activeUsers ?? 0} active · {summary?.suspendedUsers ?? 0} suspended
          </p>
        </div>

        <div className="surface-card p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-navy-500">
            <span>Active Subscriptions</span>
            <Layers size={16} className="text-[var(--accent-lime-ink)]" />
          </div>
          <p className="text-3xl font-extrabold text-navy-950">
            {summary?.activeSubscriptions ?? 0}
          </p>
          <p className="text-xs text-navy-500">
            of {summary?.totalSubscriptions ?? 0} total subscriptions
          </p>
        </div>

        <div className="surface-card p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-navy-500">
            <span>Total Payments</span>
            <CreditCard size={16} className="text-[var(--accent-lime-ink)]" />
          </div>
          <p className="text-3xl font-extrabold text-navy-950">{summary?.totalPayments ?? 0}</p>
          <p className="text-xs text-navy-500">
            {summary?.successfulPayments ?? 0} verified · {summary?.failedPayments ?? 0} failed/cancelled
          </p>
        </div>

        <div className="surface-card p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-navy-500">
            <span>Revenue Collected</span>
            <IndianRupee size={16} className="text-[var(--accent-lime-ink)]" />
          </div>
          <p className="text-3xl font-extrabold text-navy-950">
            {formatInr(summary?.totalRevenueInr ?? 0)}
          </p>
          <p className="text-xs text-navy-500">
            MRR run-rate {formatInr(summary?.monthlyRecurringRevenueInr ?? 0)}/mo
          </p>
        </div>
      </div>

      {/* Subscription Status Breakdown */}
      <div className="surface-card p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Activity size={18} className="text-[var(--accent-lime-ink)]" />
          <h2 className="text-lg font-bold text-navy-950">Subscription Lifecycle Breakdown</h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-4">
          <div className="rounded-[10px] border border-[rgba(17,28,51,0.08)] bg-[var(--bg-elevated)] p-4">
            <p className="text-xs font-semibold text-navy-500 uppercase">Active</p>
            <p className="text-2xl font-bold text-navy-950 mt-1">
              {summary?.activeSubscriptions ?? 0}
            </p>
          </div>
          <div className="rounded-[10px] border border-[rgba(17,28,51,0.08)] bg-[var(--bg-elevated)] p-4">
            <p className="text-xs font-semibold text-navy-500 uppercase">Pending Checkout</p>
            <p className="text-2xl font-bold text-navy-950 mt-1">
              {summary?.pendingSubscriptions ?? 0}
            </p>
          </div>
          <div className="rounded-[10px] border border-[rgba(17,28,51,0.08)] bg-[var(--bg-elevated)] p-4">
            <p className="text-xs font-semibold text-navy-500 uppercase">Cancelled</p>
            <p className="text-2xl font-bold text-navy-950 mt-1">
              {summary?.cancelledSubscriptions ?? 0}
            </p>
          </div>
          <div className="rounded-[10px] border border-[rgba(17,28,51,0.08)] bg-[var(--bg-elevated)] p-4">
            <p className="text-xs font-semibold text-navy-500 uppercase">Expired</p>
            <p className="text-2xl font-bold text-navy-950 mt-1">
              {summary?.expiredSubscriptions ?? 0}
            </p>
          </div>
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="surface-card p-6 space-y-4">
        <div>
          <h2 className="text-lg font-bold text-navy-950">Recent Platform Transactions</h2>
          <p className="text-xs text-navy-500">
            Latest verified, pending, and failed checkout orders across customer workspaces.
          </p>
        </div>

        {recentTransactions.length === 0 ? (
          <div className="rounded-[10px] border border-dashed border-[rgba(17,28,51,0.16)] p-6 text-center text-sm text-navy-500">
            No payment transactions have been recorded on the platform yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[rgba(17,28,51,0.1)] text-xs uppercase tracking-wider text-navy-500">
                  <th className="py-2.5 pr-4">Transaction ID</th>
                  <th className="py-2.5 pr-4">Customer</th>
                  <th className="py-2.5 pr-4">Plan</th>
                  <th className="py-2.5 pr-4">Amount</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(17,28,51,0.06)]">
                {recentTransactions.map((tx) => (
                  <tr key={tx.id}>
                    <td className="py-3 pr-4 font-mono text-xs text-navy-800">
                      {tx.transactionId}
                    </td>
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-navy-950">{tx.customerName}</p>
                      <p className="text-xs text-navy-500">{tx.customerEmail}</p>
                    </td>
                    <td className="py-3 pr-4 text-navy-800">
                      {tx.planName} ({tx.billingCycle})
                    </td>
                    <td className="py-3 pr-4 font-semibold text-navy-950">
                      {formatInr(tx.amountInr)}
                    </td>
                    <td className="py-3 pr-4">
                      <Badge status={tx.status} />
                    </td>
                    <td className="py-3 text-xs text-navy-500">
                      {formatDateTime(tx.paidAt || tx.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
