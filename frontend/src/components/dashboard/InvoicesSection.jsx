import { useState } from 'react';
import { Download, FileText } from 'lucide-react';
import Alert from '../ui/Alert.jsx';
import Badge from '../ui/Badge.jsx';
import Spinner from '../ui/Spinner.jsx';
import { billingService } from '../../services/billingService.js';
import { formatInr } from '../../utils/pricing.js';
import { formatDate } from '../../utils/format.js';

export default function InvoicesSection({
  invoices = [],
  loading = false,
  error = '',
  onRetry,
}) {
  const [downloadingId, setDownloadingId] = useState(null);
  const [downloadError, setDownloadError] = useState('');

  const handleDownload = async (invoice) => {
    setDownloadingId(invoice.id);
    setDownloadError('');
    try {
      await billingService.downloadInvoicePdf(invoice.id, invoice.invoiceNumber);
    } catch (err) {
      setDownloadError(err.message || 'Failed to download invoice PDF.');
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="surface-card p-6 space-y-4">
      <div className="flex items-center justify-between gap-3 border-b border-[rgba(17,28,51,0.08)] pb-3">
        <div className="flex items-center gap-2">
          <FileText size={18} className="text-[var(--accent-lime-ink)]" />
          <h2 className="text-lg font-bold text-navy-950">Invoices ({invoices.length})</h2>
        </div>
      </div>

      {downloadError && (
        <Alert tone="error" message={downloadError} onClose={() => setDownloadError('')} />
      )}

      {loading ? (
        <div className="py-8 flex justify-center">
          <Spinner label="Loading invoices..." />
        </div>
      ) : error ? (
        <div className="space-y-3">
          <Alert tone="error" message={error} />
          {onRetry && (
            <button type="button" onClick={onRetry} className="btn btn-secondary btn-sm">
              Retry
            </button>
          )}
        </div>
      ) : invoices.length === 0 ? (
        <div className="rounded-[10px] border border-dashed border-[rgba(17,28,51,0.18)] bg-[var(--bg-elevated)] p-6 text-center space-y-2">
          <FileText size={22} className="mx-auto text-navy-400" />
          <p className="text-sm font-bold text-navy-950">No invoices available yet</p>
          <p className="text-xs text-navy-600 max-w-md mx-auto">
            PDF invoices are generated automatically once a paid subscription payment is verified.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse min-w-[640px]">
            <thead>
              <tr className="border-b border-[rgba(17,28,51,0.1)] text-xs uppercase text-navy-500">
                <th className="py-2.5 pr-4">Invoice Number</th>
                <th className="py-2.5 pr-4">Issue Date</th>
                <th className="py-2.5 pr-4">Subscription</th>
                <th className="py-2.5 pr-4">Amount</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5 text-right">PDF</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[rgba(17,28,51,0.06)]">
              {invoices.map((inv) => (
                <tr key={inv.id}>
                  <td className="py-3 pr-4 font-mono text-xs font-semibold text-navy-950">
                    {inv.invoiceNumber}
                  </td>
                  <td className="py-3 pr-4 text-navy-600">{formatDate(inv.issuedAt)}</td>
                  <td className="py-3 pr-4 text-navy-900">
                    {inv.planName} ({inv.billingCycle})
                  </td>
                  <td className="py-3 pr-4 font-semibold text-navy-950">
                    {formatInr(inv.totalInr)}
                  </td>
                  <td className="py-3 pr-4">
                    <Badge status={inv.status} />
                  </td>
                  <td className="py-3 text-right">
                    <button
                      type="button"
                      disabled={downloadingId === inv.id}
                      onClick={() => handleDownload(inv)}
                      className="btn btn-secondary btn-sm"
                    >
                      <Download size={14} />
                      {downloadingId === inv.id ? 'Downloading...' : 'Download PDF'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
