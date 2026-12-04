import { useState } from 'react';
import PricingSection from '../components/pricing/PricingSection.jsx';
import PricingComparisonTable from '../components/pricing/PricingComparisonTable.jsx';
import { DEFAULT_PLANS } from '../utils/pricing.js';

export default function PricingPage() {
  const [billingCycle, setBillingCycle] = useState('MONTHLY');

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

      <PricingSection
        plans={DEFAULT_PLANS}
        billingCycle={billingCycle}
        onBillingCycleChange={setBillingCycle}
      />

      <PricingComparisonTable plans={DEFAULT_PLANS} billingCycle={billingCycle} />
    </>
  );
}
