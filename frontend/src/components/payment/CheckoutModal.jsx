import { useEffect, useState } from 'react';
import { CheckCircle2, CreditCard, ShieldCheck, X } from 'lucide-react';
import Alert from '../ui/Alert.jsx';
import Spinner from '../ui/Spinner.jsx';
import { billingService } from '../../services/billingService.js';
import { formatInr, getCheckoutSummary } from '../../utils/pricing.js';
import { loadRazorpayCheckout } from '../../utils/razorpay.js';

export default function CheckoutModal({
  open,
  plan,
  billingCycle = 'MONTHLY',
  subscriptionId = null,
  onClose,
  onSuccess,
}) {
  const [order, setOrder] = useState(null);
  const [busy, setBusy] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState('');
  const [verifiedResult, setVerifiedResult] = useState(null);

  useEffect(() => {
    if (!open) {
      setOrder(null);
      setBusy(false);
      setVerifying(false);
      setError('');
      setVerifiedResult(null);
    }
  }, [open]);

  useEffect(() => {
    if (!open || busy || verifying) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, busy, verifying, onClose]);

  if (!open || !plan) return null;

  const summary = getCheckoutSummary(plan, billingCycle);

  const verifyWithBackend = async ({
    gatewayOrderId,
    gatewayPaymentId,
    gatewaySignature,
    paymentMethod,
  }) => {
    setVerifying(true);
    setError('');
    try {
      const result = await billingService.verifyPayment({
        gatewayOrderId,
        gatewayPaymentId,
        gatewaySignature,
        paymentMethod,
      });
      setVerifiedResult(result);
      onSuccess?.(result);
    } catch (err) {
      setError(err.message || 'Payment verification failed.');
    } finally {
      setVerifying(false);
      setBusy(false);
    }
  };

  const handleProceedToPay = async () => {
    if (busy || verifying) return;
    setBusy(true);
    setError('');

    try {
      const createdOrder = await billingService.createPaymentOrder({
        subscriptionId,
        planId: subscriptionId ? undefined : plan.id,
        billingCycle,
      });

      if (createdOrder.sandboxMode || !createdOrder.keyId) {
        setOrder(createdOrder);
        setBusy(false);
        return;
      }

      const loaded = await loadRazorpayCheckout();
      if (!loaded || !window.Razorpay) {
        setError(
          'Razorpay Checkout script could not be loaded. Check network access and retry.'
        );
        setBusy(false);
        return;
      }

      const rzp = new window.Razorpay({
        key: createdOrder.keyId,
        amount: createdOrder.amountPaise,
        currency: createdOrder.currency,
        name: 'Planora',
        description: `${createdOrder.planName} (${createdOrder.billingCycle}) Test Subscription`,
        order_id: createdOrder.gatewayOrderId,
        prefill: {
          name: createdOrder.customerName,
          email: createdOrder.customerEmail,
        },
        theme: { color: '#111c33' },
        handler: async (rzpResponse) => {
          await verifyWithBackend({
            gatewayOrderId: rzpResponse.razorpay_order_id,
            gatewayPaymentId: rzpResponse.razorpay_payment_id,
            gatewaySignature: rzpResponse.razorpay_signature,
            paymentMethod: 'RAZORPAY_TEST',
          });
        },
        modal: {
          ondismiss: async () => {
            try {
              await billingService.recordPaymentFailure({
                gatewayOrderId: createdOrder.gatewayOrderId,
                reason: 'Checkout dismissed by user',
                cancelled: true,
              });
            } catch {
              // ignore logging error
            }
            setError('Payment checkout was cancelled. Subscription remains inactive.');
            setBusy(false);
          },
        },
      });

      rzp.on('payment.failed', async (failureEvent) => {
        const reason =
          failureEvent?.error?.description || 'Razorpay test payment failed at gateway';
        try {
          await billingService.recordPaymentFailure({
            gatewayOrderId: createdOrder.gatewayOrderId,
            reason,
            cancelled: false,
          });
        } catch {
          // ignore logging error
        }
        setError(reason);
        setBusy(false);
      });

      rzp.open();
    } catch (err) {
      setError(err.message || 'Unable to initiate payment order.');
      setBusy(false);
    }
  };

  const handleSimulatorComplete = async () => {
    if (!order || busy || verifying) return;
    await verifyWithBackend({
      gatewayOrderId: order.gatewayOrderId,
      gatewayPaymentId: order.sandboxPaymentId,
      gatewaySignature: order.sandboxSignature,
      paymentMethod: 'SANDBOX_SIMULATOR',
    });
  };

  const handleSimulatorFail = async (cancelled) => {
    if (!order || busy || verifying) return;
    setBusy(true);
    setError('');
    try {
      await billingService.recordPaymentFailure({
        gatewayOrderId: order.gatewayOrderId,
        reason: cancelled
          ? 'Simulated checkout cancelled by user'
          : 'Simulated test payment failure',
        cancelled,
      });
      setOrder(null);
      setError(
        cancelled
          ? 'Payment cancelled. Your subscription was not activated.'
          : 'Simulated payment failed. Your subscription was not activated.'
      );
    } catch (err) {
      setError(err.message || 'Failed to update payment status.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/50 px-4 py-6 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
    >
      <div className="surface-card w-full max-w-lg p-6 sm:p-7 space-y-5 shadow-lg">
        <div className="flex items-start justify-between gap-3 border-b border-[rgba(17,28,51,0.08)] pb-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent-lime-ink)]">
              Test Mode Checkout
            </p>
            <h2 id="checkout-modal-title" className="text-xl font-bold text-navy-950 mt-0.5">
              Complete {plan.name} Subscription
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy || verifying}
            aria-label="Close checkout"
            className="rounded p-1.5 text-navy-500 hover:bg-[var(--bg-subtle)] hover:text-navy-900"
          >
            <X size={18} />
          </button>
        </div>

        {error && (
          <Alert tone="error" message={error} onClose={() => setError('')} />
        )}

        {verifiedResult ? (
          <div className="space-y-4">
            <div className="rounded-[12px] border border-[var(--status-success-border)] bg-[var(--status-success-bg)] p-5 space-y-2">
              <div className="flex items-center gap-2 text-[var(--status-success-text)] font-bold">
                <CheckCircle2 size={20} />
                <span>Payment Verified & Subscription Activated</span>
              </div>
              <p className="text-sm text-navy-800">
                Your <strong>{verifiedResult.subscription?.plan?.name}</strong> (
                {verifiedResult.subscription?.billingCycle}) subscription is now active.
              </p>
              {verifiedResult.invoice && (
                <p className="text-xs text-navy-600">
                  Invoice issued: <strong>{verifiedResult.invoice.invoiceNumber}</strong> · Paid{' '}
                  <strong>{formatInr(verifiedResult.invoice.totalInr)}</strong>
                </p>
              )}
            </div>
            <div className="flex justify-end">
              <button type="button" onClick={onClose} className="btn btn-primary btn-sm">
                Done
              </button>
            </div>
          </div>
        ) : verifying ? (
          <div className="py-8 flex justify-center">
            <Spinner label="Verifying payment signature with server..." />
          </div>
        ) : (
          <div className="space-y-5">
            <div className="rounded-[12px] border border-[rgba(17,28,51,0.12)] bg-[var(--bg-elevated)] p-4 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-bold text-navy-950">{plan.name} Plan</p>
                  <p className="text-xs text-navy-600">
                    {summary.billingCycle === 'YEARLY' ? 'Annual billing' : 'Monthly billing'}
                  </p>
                </div>
                <p className="text-2xl font-extrabold text-navy-950">
                  {formatInr(summary.totalPayableInr)}
                </p>
              </div>
              {summary.billingCycle === 'YEARLY' && summary.annualSavingsInr > 0 && (
                <p className="text-xs font-semibold text-[var(--accent-lime-ink)]">
                  Includes {summary.savingsPercent}% annual discount (saving{' '}
                  {formatInr(summary.annualSavingsInr)}/year)
                </p>
              )}
              <div className="flex items-center gap-2 pt-2 border-t border-[rgba(17,28,51,0.08)] text-xs text-navy-500">
                <ShieldCheck size={14} className="text-[var(--accent-lime-ink)] shrink-0" />
                <span>
                  Amount is calculated and verified server-side. No real money is charged in test
                  mode.
                </span>
              </div>
            </div>

            {order && order.sandboxMode ? (
              <div className="rounded-[12px] border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] p-4 space-y-3">
                <div className="space-y-1">
                  <p className="text-sm font-bold text-[var(--status-warning-text)]">
                    Sandbox Payment Simulator (No Razorpay Keys Configured)
                  </p>
                  <p className="text-xs text-navy-700 leading-relaxed">
                    Order <span className="font-mono font-semibold">{order.gatewayOrderId}</span>{' '}
                    created for <strong>{formatInr(order.amountInr)}</strong>. To open live
                    Razorpay Test Checkout instead, set <code>RAZORPAY_KEY_ID</code> (
                    <code>rzp_test_*</code>) and <code>RAZORPAY_KEY_SECRET</code> on the backend.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busy || verifying}
                    onClick={handleSimulatorComplete}
                    className="btn btn-primary btn-sm"
                  >
                    Complete Simulated Test Payment
                  </button>
                  <button
                    type="button"
                    disabled={busy || verifying}
                    onClick={() => handleSimulatorFail(false)}
                    className="btn btn-danger btn-sm"
                  >
                    Simulate Failure
                  </button>
                  <button
                    type="button"
                    disabled={busy || verifying}
                    onClick={() => handleSimulatorFail(true)}
                    className="btn btn-secondary btn-sm"
                  >
                    Cancel Payment
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap justify-end gap-2.5 pt-2 border-t border-[rgba(17,28,51,0.08)]">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={busy}
                  className="btn btn-secondary btn-sm"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleProceedToPay}
                  className="btn btn-primary btn-sm"
                >
                  <CreditCard size={15} />
                  {busy ? 'Creating Order...' : `Pay ${formatInr(summary.totalPayableInr)}`}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

