export default function BillingToggle({ billingCycle, onChange }) {
  const isYearly = billingCycle === 'YEARLY';

  return (
    <div className="billing-toggle-bar" id="billing-controls">
      <div className="billing-toggle" role="radiogroup" aria-label="Billing cycle">
        <button
          type="button"
          className={`billing-option ${!isYearly ? 'is-active' : ''}`.trim()}
          role="radio"
          aria-checked={!isYearly}
          id="billing-monthly"
          onClick={() => onChange('MONTHLY')}
        >
          Monthly
        </button>
        <button
          type="button"
          className={`billing-option ${isYearly ? 'is-active' : ''}`.trim()}
          role="radio"
          aria-checked={isYearly}
          id="billing-yearly"
          onClick={() => onChange('YEARLY')}
        >
          <span>Yearly</span>
          <span className="savings-pill">Save 25%</span>
        </button>
      </div>
      <p className="billing-savings-summary" id="billing-savings-summary" aria-live="polite">
        {isYearly ? (
          <>
            Annual billing active: <strong>Save ₹2,400/yr</strong> on Professional (₹7,188/yr) and{' '}
            <strong>₹4,500/yr</strong> on Business (₹13,488/yr).
          </>
        ) : (
          'Switch to yearly billing to save 25% on Professional and Business plans.'
        )}
      </p>
    </div>
  );
}
