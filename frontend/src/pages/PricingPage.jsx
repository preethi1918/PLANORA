import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PricingSection from '../components/pricing/PricingSection.jsx';
import PricingComparisonTable from '../components/pricing/PricingComparisonTable.jsx';
import CheckoutModal from '../components/payment/CheckoutModal.jsx';
import Alert from '../components/ui/Alert.jsx';
import { DEFAULT_PLANS } from '../utils/pricing.js';
import { useAuth } from '../hooks/useAuth.js';
import { planService } from '../services/planService.js';
import { subscriptionService } from '../services/subscriptionService.js';

export default function PricingPage() {
  const [plans, setPlans] = useState(DEFAULT_PLANS);
  const [billingCycle, setBillingCycle] = useState('MONTHLY');
  const [activeSub, setActiveSub] = useState(null);
  const [loadingPlanCode, setLoadingPlanCode] = useState('');
  const [checkoutTarget, setCheckoutTarget] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    let mounted = true;
    planService
      .getPlans()
      .then((apiPlans) => {
        if (mounted && Array.isArray(apiPlans) && apiPlans.length > 0) {
          setPlans(apiPlans);
        }
      })
      .catch(() => {
        // Fallback to DEFAULT_PLANS when backend is offline
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      setActiveSub(null);
      return;
    }
    let mounted = true;
    subscriptionService
      .getMySubscriptions()
      .then((overview) => {
        if (mounted) {
          setActiveSub(overview?.activeSubscription || null);
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [isAuthenticated]);

  const handleSelectPlan = async (plan, cycle) => {
    setFeedback(null);
    if (!isAuthenticated) {
      navigate(`/register?plan=${encodeURIComponent(plan.code)}&cycle=${encodeURIComponent(cycle)}`);
      return;
    }

    if (Number(plan.monthlyPriceInr) === 0) {
      setLoadingPlanCode(plan.code);
      try {
        await subscriptionService.createSubscription({ planId: plan.id, billingCycle: cycle });
        navigate('/dashboard/subscription');
      } catch (err) {
        setFeedback({ tone: 'error', message: err.message });
      } finally {
        setLoadingPlanCode('');
      }
      return;
    }

    if (activeSub && plan.monthlyPriceInr > activeSub.plan.monthlyPriceInr) {
      setLoadingPlanCode(plan.code);
      try {
        const pendingUpgrade = await subscriptionService.upgradeSubscription(activeSub.id, {
          targetPlanId: plan.id,
          billingCycle: cycle,
        });
        setCheckoutTarget({ plan, billingCycle: cycle, subscriptionId: pendingUpgrade.id });
      } catch (err) {
        setFeedback({ tone: 'error', message: err.message });
      } finally {
        setLoadingPlanCode('');
      }
      return;
    }

    setCheckoutTarget({ plan, billingCycle: cycle, subscriptionId: null });
  };

  const handleCheckoutSuccess = (result) => {
    setActiveSub(result?.subscription || null);
    setFeedback({
      tone: 'success',
      message: `${result?.subscription?.plan?.name || 'Plan'} activated! Invoice ${result?.invoice?.invoiceNumber || ''} is ready in your dashboard.`,
    });
  };

  return (
    <>
      <section className="hero-section" id="hero" aria-labelledby="hero-heading">
        <div className="container hero-inner">
          <div className="hero-eyebrow">
            <span className="hero-eyebrow-dot" aria-hidden="true" />
            <span>Simple, transparent plans</span>
          </div>
          <h1 id="hero-heading" className="hero-title">
            Predictable pricing built for teams that ship on schedule.
          </h1>
          <p className="hero-subtitle">
            Start free with up to three projects, then scale into unlimited workspaces, custom
            workflows, and priority support without surprise per-feature fees.
          </p>
          <ul className="hero-assurance" aria-label="Plan highlights">
            <li>Starter free forever</li>
            <li aria-hidden="true" className="hero-assurance-sep" />
            <li>Transparent INR pricing</li>
            <li aria-hidden="true" className="hero-assurance-sep" />
            <li>Save 25% on yearly billing</li>
          </ul>
        </div>
      </section>

      {feedback && (
        <div className="container max-w-4xl mb-4">
          <Alert
            tone={feedback.tone}
            message={feedback.message}
            onClose={() => setFeedback(null)}
          />
        </div>
      )}

      <PricingSection
        plans={plans}
        billingCycle={billingCycle}
        onBillingCycleChange={setBillingCycle}
        onSelectPlan={handleSelectPlan}
        currentPlanCode={activeSub?.plan?.code}
        loadingPlanCode={loadingPlanCode}
      />

      <PricingComparisonTable plans={plans} billingCycle={billingCycle} />

      <CheckoutModal
        open={Boolean(checkoutTarget)}
        plan={checkoutTarget?.plan}
        billingCycle={checkoutTarget?.billingCycle}
        subscriptionId={checkoutTarget?.subscriptionId}
        onClose={() => setCheckoutTarget(null)}
        onSuccess={handleCheckoutSuccess}
      />
    </>
  );
}
