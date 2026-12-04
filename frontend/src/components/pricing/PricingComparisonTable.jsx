import { Check, Minus } from 'lucide-react';
import { calculateAnnualSavings, formatInr } from '../../utils/pricing.js';

function CellValue({ value }) {
  if (value === true) {
    return (
      <span className="inline-flex items-center gap-1.5 text-[var(--accent-lime-ink)] font-medium">
        <Check size={16} aria-label="Included" />
      </span>
    );
  }
  if (value === false) {
    return (
      <span className="inline-flex items-center text-navy-400">
        <Minus size={16} aria-label="Not included" />
      </span>
    );
  }
  return <span className="text-navy-800 font-medium">{value}</span>;
}

export default function PricingComparisonTable({ plans, billingCycle = 'MONTHLY' }) {
  const starter = plans.find((p) => p.code === 'STARTER') || plans[0];
  const pro = plans.find((p) => p.code === 'PROFESSIONAL') || plans[1];
  const business = plans.find((p) => p.code === 'BUSINESS') || plans[2];

  const rows = [
    {
      label: 'Active billing price',
      starter: formatInr(billingCycle === 'YEARLY' ? starter?.yearlyMonthlyEquivalentInr : starter?.monthlyPriceInr) + '/mo',
      pro: formatInr(billingCycle === 'YEARLY' ? pro?.yearlyMonthlyEquivalentInr : pro?.monthlyPriceInr) + '/mo',
      business:
        formatInr(billingCycle === 'YEARLY' ? business?.yearlyMonthlyEquivalentInr : business?.monthlyPriceInr) +
        '/mo',
    },
    {
      label: 'Total annual amount',
      starter: '₹0 / year',
      pro: `${formatInr(pro?.yearlyTotalInr || 7188)} / year`,
      business: `${formatInr(business?.yearlyTotalInr || 13488)} / year`,
    },
    {
      label: 'Annual billing savings',
      starter: 'Free forever',
      pro: `Save ${formatInr(calculateAnnualSavings(pro))}/yr`,
      business: `Save ${formatInr(calculateAnnualSavings(business))}/yr`,
    },
    {
      label: 'Projects',
      starter: starter?.maxProjects || '3 projects',
      pro: pro?.maxProjects || 'Unlimited',
      business: business?.maxProjects || 'Unlimited',
    },
    {
      label: 'Task management',
      starter: 'Basic',
      pro: 'Advanced',
      business: 'Advanced + custom stages',
    },
    {
      label: 'Workspace storage',
      starter: `${starter?.storageGb ?? 1} GB`,
      pro: `${pro?.storageGb ?? 50} GB`,
      business: `${business?.storageGb ?? 500} GB`,
    },
    {
      label: 'Team members',
      starter: starter?.maxMembers || '1 member',
      pro: pro?.maxMembers || '10 team members',
      business: business?.maxMembers || 'Unlimited',
    },
    {
      label: 'Support level',
      starter: starter?.supportTier || 'Community support',
      pro: pro?.supportTier || 'Priority support',
      business: business?.supportTier || 'Dedicated support',
    },
    {
      label: 'Analytics & reporting',
      starter: false,
      pro: 'Advanced analytics',
      business: 'Performance reports',
    },
    {
      label: 'Custom workflows',
      starter: false,
      pro: false,
      business: true,
    },
    {
      label: 'Advanced permissions',
      starter: false,
      pro: false,
      business: true,
    },
  ];

  return (
    <section className="comparison-section" id="compare" aria-labelledby="compare-heading">
      <div className="container">
        <div className="section-header">
          <span className="section-eyebrow">Side-by-Side Breakdown</span>
          <h2 id="compare-heading" className="section-title">
            Compare plans in detail
          </h2>
          <p className="section-subtitle">
            Every workspace limit, support SLA, and annual billing total across Starter,
            Professional, and Business.
          </p>
        </div>

        <div className="comparison-table-wrap">
          <table className="comparison-table">
            <thead>
              <tr>
                <th scope="col">Capability</th>
                <th scope="col">{starter?.name || 'Starter'}</th>
                <th scope="col" className="is-highlighted-col">
                  {pro?.name || 'Professional'}
                </th>
                <th scope="col">{business?.name || 'Business'}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.label}>
                  <th scope="row" className="font-semibold text-navy-900">
                    {row.label}
                  </th>
                  <td>
                    <CellValue value={row.starter} />
                  </td>
                  <td className="is-highlighted-col">
                    <CellValue value={row.pro} />
                  </td>
                  <td>
                    <CellValue value={row.business} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
