import { formatInr } from '../../utils/pricing.js';

function CheckIcon() {
  return (
    <svg className="check-icon" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M3.5 8.5L6.5 11.5L12.5 4.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function PricingCard({
  plan,
  billingCycle = 'MONTHLY',
  onSelectPlan,
  isCurrentPlan = false,
  isLoading = false,
}) {
  const codeLower = (plan.code || '').toLowerCase();
  const isStarter = codeLower === 'starter';
  const isPro = codeLower === 'professional';
  const isBusiness = codeLower === 'business';
  const isYearly = billingCycle === 'YEARLY';

  const displayMonthlyPrice = isYearly ? plan.yearlyMonthlyEquivalentInr : plan.monthlyPriceInr;

  const buttonVariant = isPro ? 'btn-accent' : isStarter ? 'btn-secondary' : 'btn-primary';

  return (
    <article
      className={`pricing-card pricing-card--${codeLower} ${isPro ? 'is-featured' : ''}`.trim()}
      data-plan={codeLower}
      aria-labelledby={`plan-${codeLower}-title`}
    >
      {isPro && (
        <span className="plan-ribbon plan-ribbon--popular">{plan.badgeText || 'Most Popular'}</span>
      )}
      {isBusiness && (
        <span className="plan-ribbon plan-ribbon--value">{plan.badgeText || 'Best Value'}</span>
      )}

      <div className="pricing-card-header">
        <div className="pricing-card-top">
          <h3 id={`plan-${codeLower}-title`} className="plan-name">
            {plan.name}
          </h3>
          {isStarter && <span className="plan-tier-tag">{plan.badgeText || 'Free forever'}</span>}
        </div>
        <p className="plan-description">{plan.description}</p>
      </div>

      <div className="plan-price-block">
        <div className="plan-price-row">
          <span className="plan-price" data-testid={`price-${codeLower}`}>
            {formatInr(displayMonthlyPrice)}
          </span>
          <span className="plan-period">per month</span>
        </div>

        {isStarter ? (
          <p className="plan-billing-note">Free forever. No credit card required.</p>
        ) : (
          <p className="plan-billing-note">
            {isYearly
              ? `Billed annually at ${formatInr(plan.yearlyTotalInr)}/year`
              : `Billed monthly · ${formatInr(plan.yearlyMonthlyEquivalentInr)}/mo on annual billing`}
          </p>
        )}
      </div>

      <div className="plan-cta">
        <button
          type="button"
          className={`btn ${buttonVariant} btn-full`}
          disabled={isLoading || isCurrentPlan}
          onClick={() => onSelectPlan?.(plan, billingCycle)}
        >
          {isCurrentPlan
            ? 'Current Active Plan'
            : isLoading
              ? 'Preparing...'
              : plan.ctaLabel || `Choose ${plan.name}`}
        </button>
      </div>

      <div className="plan-features-wrap">
        <p className="plan-features-label">
          {plan.featuresLabel || `Included in ${plan.name}`}
        </p>
        <ul className="plan-features">
          {(plan.features || []).map((feature) => (
            <li key={feature}>
              <CheckIcon />
              <span>{feature}</span>
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}
