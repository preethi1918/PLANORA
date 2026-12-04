import { Link } from 'react-router-dom';

const PRINCIPLES = [
  {
    title: 'Transparent Pricing First',
    body: 'Teams should never need a sales call just to understand what a workspace costs at 10 seats or 50 GB of storage. Planora publishes every monthly and annual INR price upfront.',
  },
  {
    title: 'Calm, High-Signal Interface',
    body: 'We design with warm off-white surfaces, legible deep navy typography, and restrained lime accents so product leads spend time shipping rather than parsing cluttered dashboards.',
  },
  {
    title: 'Verified Financial Integrity',
    body: 'Paid subscriptions only activate after server-side signature verification, amounts are always computed on the backend, and every successful payment produces an itemized PDF invoice.',
  },
];

export default function AboutPage() {
  return (
    <section className="py-16">
      <div className="container max-w-4xl">
        <div className="section-header mb-12">
          <span className="section-eyebrow">About Planora</span>
          <h1 className="hero-title text-3xl sm:text-4xl">
            Built for product teams that value predictability
          </h1>
          <p className="section-subtitle">
            Planora brings structured project execution and transparent SaaS subscription
            management together in one cohesive platform.
          </p>
        </div>

        <div className="surface-card p-8 sm:p-10 space-y-6 mb-10">
          <h2 className="text-2xl font-bold text-navy-950">Why we built Planora</h2>
          <p className="text-base text-navy-600 leading-relaxed">
            Growing software teams often outgrow basic task lists while finding enterprise tools
            overbuilt and opaque in pricing. Planora bridges that gap with three straightforward
            tiers—Starter, Professional, and Business—backed by automated billing workflows,
            subscription audit trails, and role-based administration.
          </p>
          <p className="text-base text-navy-600 leading-relaxed">
            From early three-project pilots on our free Starter tier to multi-team Business
            deployments with custom workflows and 500 GB storage, your subscription scales cleanly
            without lock-in surprises.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3 mb-12">
          {PRINCIPLES.map((item) => (
            <div key={item.title} className="surface-card p-6 space-y-2.5">
              <h3 className="text-lg font-bold text-navy-950">{item.title}</h3>
              <p className="text-sm text-navy-600 leading-relaxed">{item.body}</p>
            </div>
          ))}
        </div>

        <div className="text-center flex flex-wrap justify-center gap-3">
          <Link to="/pricing" className="btn btn-primary">
            View pricing plans
          </Link>
          <Link to="/contact" className="btn btn-secondary">
            Contact our team
          </Link>
        </div>
      </div>
    </section>
  );
}
