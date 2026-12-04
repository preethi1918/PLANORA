import { useNavigate } from 'react-router-dom';
import PricingCard from './PricingCard.jsx';
import { DEFAULT_PLANS } from '../../utils/pricing.js';

export default function PricingSection({ plans = DEFAULT_PLANS, billingCycle = 'MONTHLY', onSelectPlan }) {
  const navigate = useNavigate();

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
        <div className="pricing-grid" id="pricing-grid">
          {plans.map((plan) => (
            <PricingCard
              key={plan.code}
              plan={plan}
              billingCycle={billingCycle}
              onSelectPlan={handleSelect}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
