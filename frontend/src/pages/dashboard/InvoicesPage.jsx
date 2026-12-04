import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { billingService } from '../../services/billingService.js';
import InvoicesSection from '../../components/dashboard/InvoicesSection.jsx';

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadInvoices = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await billingService.getMyInvoices();
      setInvoices(data);
    } catch (err) {
      setError(err.message || 'Unable to load invoices.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInvoices();
  }, [loadInvoices]);

  return (
    <div className="space-y-6">
      <div className="surface-card p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-950">Invoices</h1>
          <p className="text-sm text-navy-600">
            Download PDF receipts and GST-ready invoices for your verified subscription payments.
          </p>
        </div>
        <Link to="/dashboard/billing" className="btn btn-secondary btn-sm">
          Billing History
        </Link>
      </div>

      <InvoicesSection
        invoices={invoices}
        loading={loading}
        error={error}
        onRetry={loadInvoices}
      />
    </div>
  );
}
