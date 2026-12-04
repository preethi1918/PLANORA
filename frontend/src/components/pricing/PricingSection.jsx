import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import BillingToggle from './BillingToggle.jsx';
import PricingCard from './PricingCard.jsx';
import { DEFAULT_PLANS } from '../../utils/pricing.js';

export default function PricingSection({
  plans = DEFAULT_PLANS,
  billingCycle: controlledCycle,
  onBillingCycleChange,
  onSelectPlan,
  currentPlanCode,
  loadingPlanCode,
  showToggle = true,
}) {
  const [internalCycle, setInternalCycle] = useState('MONTHLY');
  const navigate = useNavigate();

  const billingCycle = controlledCycle ?? internalCycle;
  const handleCycleChange = onBillingCycleChange ?? setInternalCycle;

  const handleSelect = (plan, cycle) => {
    if (onSelectPlan) {
      onSelectPlan(plan, cycle);
      return;
    }
    navigate(`/register?plan=${encodeURIComponent(plan.code)}&cycle=${encodeURIComponent(cycle)}`);
  };

  return (
    <section className="pricing-section" id="pricing" aria-labelledby="pricing-heading">
      <div className="container">
        <h2 id="pricing-heading" className="sr-only">
          Pricing plans
        </h2>
        {showToggle && (
          <BillingToggle billingCycle={billingCycle} onChange={handleCycleChange} />
        )}
        <div className="pricing-grid" id="pricing-grid">
          {plans.map((plan) => (
            <PricingCard
              key={plan.code}
              plan={plan}
              billingCycle={billingCycle}
              onSelectPlan={handleSelect}
              isCurrentPlan={
                Boolean(currentPlanCode) &&
                currentPlanCode.toUpperCase() === (plan.code || '').toUpperCase()
              }
              isLoading={loadingPlanCode === plan.code}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
