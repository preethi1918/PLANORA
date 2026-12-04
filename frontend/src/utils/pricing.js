export const DEFAULT_PLANS = [
  {
    id: 1,
    code: 'STARTER',
    name: 'Starter',
    description:
      'For individuals and early projects getting organized with calm, structured workflows.',
    monthlyPriceInr: 0,
    yearlyMonthlyEquivalentInr: 0,
    yearlyTotalInr: 0,
    badgeText: 'Free forever',
    featured: false,
    featuresLabel: 'Included in Starter',
    features: [
      '3 projects',
      'Basic task management',
      '1 GB storage',
      'Community support',
    ],
    maxProjects: '3 projects',
    maxMembers: '1 member',
    storageGb: 1,
    supportTier: 'Community support',
    analytics: 'Basic overview',
    customWorkflows: false,
    performanceReports: false,
    advancedPermissions: false,
    ctaLabel: 'Start free',
  },
  {
    id: 2,
    code: 'PROFESSIONAL',
    name: 'Professional',
    description:
      'For growing product teams managing active roadmaps, milestones, and cross-functional releases.',
    monthlyPriceInr: 799,
    yearlyMonthlyEquivalentInr: 599,
    yearlyTotalInr: 7188,
    badgeText: 'Most Popular',
    featured: true,
    featuresLabel: 'Everything in Starter, plus',
    features: [
      'Unlimited projects',
      'Advanced task management',
      '50 GB storage',
      'Priority support',
      'Advanced analytics',
      '10 team members',
    ],
    maxProjects: 'Unlimited',
    maxMembers: '10 team members',
    storageGb: 50,
    supportTier: 'Priority support',
    analytics: 'Advanced analytics',
    customWorkflows: false,
    performanceReports: false,
    advancedPermissions: false,
    ctaLabel: 'Choose Professional',
  },
  {
    id: 3,
    code: 'BUSINESS',
    name: 'Business',
    description:
      'For multi-team organizations needing custom workflows, executive reporting, and dedicated onboarding.',
    monthlyPriceInr: 1499,
    yearlyMonthlyEquivalentInr: 1124,
    yearlyTotalInr: 13488,
    badgeText: 'Best Value',
    featured: false,
    featuresLabel: 'Everything in Professional, plus',
    features: [
      'Unlimited team members',
      '500 GB storage',
      'Custom workflows',
      'Dedicated support',
      'Performance reports',
      'Advanced permissions',
    ],
    maxProjects: 'Unlimited',
    maxMembers: 'Unlimited members',
    storageGb: 500,
    supportTier: 'Dedicated support',
    analytics: 'Executive & custom',
    customWorkflows: true,
    performanceReports: true,
    advancedPermissions: true,
    ctaLabel: 'Choose Business',
  },
];

export function formatInr(amount) {
  const numeric = Number(amount || 0);
  return `₹${numeric.toLocaleString('en-IN')}`;
}

export function calculateAnnualSavings(plan) {
  if (!plan || !plan.monthlyPriceInr) return 0;
  const fullYearAtMonthlyRate = Number(plan.monthlyPriceInr) * 12;
  const yearlyTotal = Number(plan.yearlyTotalInr ?? Number(plan.yearlyMonthlyEquivalentInr || 0) * 12);
  return Math.max(0, fullYearAtMonthlyRate - yearlyTotal);
}

export function calculateSavingsPercentage(plan) {
  if (!plan || !plan.monthlyPriceInr) return 0;
  const fullYear = Number(plan.monthlyPriceInr) * 12;
  if (fullYear <= 0) return 0;
  const savings = calculateAnnualSavings(plan);
  return Math.round((savings / fullYear) * 100);
}

export function getCheckoutSummary(plan, billingCycle = 'MONTHLY') {
  const isYearly = billingCycle === 'YEARLY';
  const monthlyPrice = Number(plan?.monthlyPriceInr || 0);
  const yearlyEquivalent = Number(plan?.yearlyMonthlyEquivalentInr || 0);
  const yearlyTotal = Number(plan?.yearlyTotalInr ?? yearlyEquivalent * 12);
  const totalPayableInr = isYearly ? yearlyTotal : monthlyPrice;
  const annualSavingsInr = calculateAnnualSavings(plan);
  const savingsPercent = calculateSavingsPercentage(plan);

  return {
    billingCycle: isYearly ? 'YEARLY' : 'MONTHLY',
    monthlyEquivalentInr: isYearly ? yearlyEquivalent : monthlyPrice,
    totalPayableInr,
    annualSavingsInr,
    savingsPercent,
    billingLabel:
      totalPayableInr === 0
        ? 'Free forever'
        : isYearly
          ? `${formatInr(totalPayableInr)} billed annually`
          : `${formatInr(totalPayableInr)} billed monthly`,
  };
}
