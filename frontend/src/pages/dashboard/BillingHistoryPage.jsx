import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CreditCard, Eye, RefreshCw } from 'lucide-react';
import { billingService } from '../../services/billingService.js';
import { formatInr } from '../../utils/pricing.js';
import { formatDateTime } from '../../utils/format.js';
import Alert from '../../components/ui/Alert.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Spinner from '../../components/ui/Spinner.jsx';
import InvoicesSection from '../../components/dashboard/InvoicesSection.jsx';
import TransactionDetailsModal from '../../components/dashboard/TransactionDetailsModal.jsx';

const PAYMENT_STATUS_FILTERS = ['ALL', 'SUCCESS', 'CAPTURED', 'PENDING', 'FAILED', 'REFUNDED'];

export default function BillingHistoryPage() {
  const [payments, setPayments] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [loadingPayments, setLoadingPayments] = useState(true);
  const [loadingInvoices, setLoadingInvoices] = useState(true);
  const [paymentsError, setPaymentsError] = useState('');
  const [invoicesError, setInvoicesError] = useState('');

  // Transaction details modal state
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [txLoading, setTxLoading] = useState(false);
  const [txError, setTxError] = useState('');
  const [selectedTx, setSelectedTx] = useState(null);

  const loadPayments = useCallback(async () => {
    setLoadingPayments(true);
    setPaymentsError('');
    try {
      const data = await billingService.getMyPayments({
        status: statusFilter,
        from: fromDate,
        to: toDate,
      });
      setPayments(data);
    } catch (err) {
      setPaymentsError(err.message || 'Unable to load payment transactions.');
    } finally {
      setLoadingPayments(false);
    }
  }, [statusFilter, fromDate, toDate]);

  const loadInvoices = useCallback(async () => {
    setLoadingInvoices(true);
    setInvoicesError('');
    try {
      const data = await billingService.getMyInvoices();
      setInvoices(data);
    } catch (err) {
      setInvoicesError(err.message || 'Unable to load invoices.');
    } finally {
      setLoadingInvoices(false);
    }
  }, []);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  useEffect(() => {
    loadInvoices();
  }, [loadInvoices]);

  const handleOpenTransaction = async (paymentId) => {
    setTxModalOpen(true);
    setTxLoading(true);
    setTxError('');
    setSelectedTx(null);
    try {
      const details = await billingService.getPaymentById(paymentId);
      setSelectedTx(details);
    } catch (err) {
      setTxError(err.message || 'Unable to load transaction details.');
    } finally {
      setTxLoading(false);
    }
  };

  const handleClearFilters = () => {
    setStatusFilter('ALL');
    setFromDate('');
    setToDate('');
  };

  return (
    <div className="space-y-6">
      <div className="surface-card p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-950">Billing History & Invoices</h1>
          <p className="text-sm text-navy-600">
            Review verified payment transactions, filter by status or date, and download PDF
            invoices.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/dashboard/invoices" className="btn btn-secondary btn-sm">
            Invoices View
          </Link>
          <Link to="/dashboard/subscription" className="btn btn-primary btn-sm">
            Manage Subscription
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="surface-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by payment status">
            {PAYMENT_STATUS_FILTERS.map((status) => (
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

          {(statusFilter !== 'ALL' || fromDate || toDate) && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="btn btn-ghost btn-sm"
            >
              Clear Filters
            </button>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 max-w-lg">
          <div>
            <label htmlFor="billing-from-date" className="form-label">
              From Date
            </label>
            <input
              id="billing-from-date"
              type="date"
              className="form-input"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="billing-to-date" className="form-label">
              To Date
            </label>
            <input
              id="billing-to-date"
              type="date"
              className="form-input"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Payment Transactions */}
      <div className="surface-card p-6 space-y-4">
        <div className="flex items-center justify-between gap-3 border-b border-[rgba(17,28,51,0.08)] pb-3">
          <div className="flex items-center gap-2">
            <CreditCard size={18} className="text-[var(--accent-lime-ink)]" />
            <h2 className="text-lg font-bold text-navy-950">
              Payment Transactions ({payments.length})
            </h2>
          </div>
        </div>

        {loadingPayments ? (
          <div className="py-10 flex justify-center">
            <Spinner label="Loading billing history..." />
          </div>
        ) : paymentsError ? (
          <div className="space-y-3">
            <Alert tone="error" title="Could not load billing history" message={paymentsError} />
            <button type="button" onClick={loadPayments} className="btn btn-secondary btn-sm">
              <RefreshCw size={14} />
              Retry
            </button>
          </div>
        ) : payments.length === 0 ? (
          <div className="rounded-[10px] border border-dashed border-[rgba(17,28,51,0.18)] bg-[var(--bg-elevated)] p-6 text-center space-y-2">
            <CreditCard size={22} className="mx-auto text-navy-400" />
            <p className="text-sm font-bold text-navy-950">No payment transactions found</p>
            <p className="text-xs text-navy-600 max-w-md mx-auto">
              {statusFilter !== 'ALL' || fromDate || toDate
                ? 'No transactions match your active filters. Try clearing filters.'
                : 'Completed and pending subscription payment attempts will appear here.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse min-w-[720px]">
              <thead>
                <tr className="border-b border-[rgba(17,28,51,0.1)] text-xs uppercase text-navy-500">
                  <th className="py-2.5 pr-4">Transaction ID</th>
                  <th className="py-2.5 pr-4">Plan</th>
                  <th className="py-2.5 pr-4">Amount</th>
                  <th className="py-2.5 pr-4">Payment Date</th>
                  <th className="py-2.5 pr-4">Method</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(17,28,51,0.06)]">
                {payments.map((tx) => (
                  <tr key={tx.id}>
                    <td className="py-3 pr-4 font-mono text-xs font-semibold text-navy-950">
                      {tx.transactionId}
                    </td>
                    <td className="py-3 pr-4 text-navy-900">
                      {tx.planName} ({tx.billingCycle})
                    </td>
                    <td className="py-3 pr-4 font-semibold text-navy-950">
                      {formatInr(tx.amountInr)}
                    </td>
                    <td className="py-3 pr-4 text-xs text-navy-600">
                      {formatDateTime(tx.paidAt || tx.createdAt)}
                    </td>
                    <td className="py-3 pr-4 text-navy-600">
                      {tx.paymentMethod || '—'}
                    </td>
                    <td className="py-3 pr-4">
                      <Badge status={tx.status} />
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleOpenTransaction(tx.id)}
                        className="btn btn-secondary btn-sm"
                      >
                        <Eye size={14} />
                        Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Invoices Section */}
      <InvoicesSection
        invoices={invoices}
        loading={loadingInvoices}
        error={invoicesError}
        onRetry={loadInvoices}
      />

      <TransactionDetailsModal
        open={txModalOpen}
        payment={selectedTx}
        loading={txLoading}
        error={txError}
        onClose={() => setTxModalOpen(false)}
      />
    </div>
  );
}
