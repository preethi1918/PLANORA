import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Check,
  CreditCard,
  FileText,
  Layers,
  ShieldCheck,
  Users,
} from 'lucide-react';

const CORE_FEATURES = [
  {
    icon: Layers,
    title: 'Structured Project Workspaces',
    description:
      'Organize roadmaps, milestones, and deliverables cleanly across Starter, Professional, and Business tiers.',
  },
  {
    icon: CreditCard,
    title: 'Predictable INR Billing',
    description:
      'Transparent monthly and annual subscriptions with automatic 25% annual savings and zero surprise add-ons.',
  },
  {
    icon: FileText,
    title: 'Automated PDF Invoices',
    description:
      'Every verified payment generates a numbered invoice with plan breakdown and downloadable PDF history.',
  },
  {
    icon: BarChart3,
    title: 'Executive Analytics & Reports',
    description:
      'Track workspace velocity, storage usage, and recurring revenue metrics in real time without spreadsheet exports.',
  },
  {
    icon: Users,
    title: 'Team & Role Permissions',
    description:
      'Scale from individual contributors to 10-seat teams or unlimited organizations with role-based access control.',
  },
  {
    icon: ShieldCheck,
    title: 'Verified Payment Security',
    description:
      'Backend HMAC signature verification ensures subscriptions only activate after confirmed gateway settlement.',
  },
];

const ILLUSTRATIVE_TESTIMONIALS = [
  {
    quote:
      'Moving our quarterly roadmap and billing permissions into Planora eliminated three separate spreadsheets in our first week.',
    name: 'Ananya Deshmukh',
    role: 'VP of Product, Kestrel Logistics (Illustrative)',
    plan: 'Business Plan',
  },
  {
    quote:
      'We started on the free Starter tier with two pilot projects and upgraded to Professional annual billing once all ten engineers joined.',
    name: 'Rohan Kulkarni',
    role: 'Engineering Lead, FinStack Labs (Illustrative)',
    plan: 'Professional Plan',
  },
  {
    quote:
      'Finance gets clean numbered PDF invoices for every renewal while product leads manage workspace seats without waiting on tickets.',
    name: 'Meera Nair',
    role: 'Operations Director, Northstar Retail (Illustrative)',
    plan: 'Business Plan',
  },
];

export default function HomePage() {
  return (
    <>
      <section className="hero-section" id="hero" aria-labelledby="hero-heading">
        <div className="container hero-inner">
          <div className="hero-eyebrow">
            <span className="hero-eyebrow-dot" aria-hidden="true" />
            <span>Simple, transparent SaaS platform</span>
          </div>
          <h1 id="hero-heading" className="hero-title">
            Predictable pricing built for teams that ship on schedule.
          </h1>
          <p className="hero-subtitle">
            Start free with up to three projects, then scale into unlimited workspaces, custom
            workflows, and priority support without surprise per-feature fees.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 mb-8">
            <Link to="/pricing" className="btn btn-primary">
              Explore pricing plans
              <ArrowRight size={16} />
            </Link>
            <Link to="/register" className="btn btn-accent">
              Start free account
            </Link>
            <Link to="/features" className="btn btn-secondary">
              View platform features
            </Link>
          </div>
          <ul className="hero-assurance" aria-label="Plan highlights">
            <li>Free Starter tier forever</li>
            <li aria-hidden="true" className="hero-assurance-sep" />
            <li>No credit card required to start</li>
            <li aria-hidden="true" className="hero-assurance-sep" />
            <li>Save 25% on yearly billing</li>
          </ul>
        </div>
      </section>

      <section className="py-14 border-y border-[rgba(17,28,51,0.08)] bg-[var(--bg-elevated)]">
        <div className="container grid gap-10 lg:grid-cols-12 items-center">
          <div className="lg:col-span-6 space-y-4">
            <span className="section-eyebrow mb-0">Built for operational clarity</span>
            <h2 className="text-2xl sm:text-3xl font-bold text-navy-950">
              One workspace for product execution and subscription governance.
            </h2>
            <p className="text-base text-navy-600 leading-relaxed">
              Planora pairs calm project planning with a complete subscription lifecycle engine.
              Teams can launch on Starter at ₹0, upgrade to Professional or Business as seats grow,
              switch between monthly and annual billing, and download audit-ready invoices anytime.
            </p>
            <ul className="space-y-2.5 pt-2 text-sm text-navy-800">
              <li className="flex items-center gap-2.5">
                <Check size={16} className="text-[var(--accent-lime-ink)] shrink-0" />
                <span>Real-time plan limits, renewal dates, and subscription change history</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check size={16} className="text-[var(--accent-lime-ink)] shrink-0" />
                <span>Server-verified payment orders with instant invoice generation</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check size={16} className="text-[var(--accent-lime-ink)] shrink-0" />
                <span>Dedicated administration console for MRR, ARR, and user oversight</span>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-6">
            <div className="surface-card p-6 sm:p-8 space-y-5">
              <div className="flex items-center justify-between border-b border-[rgba(17,28,51,0.08)] pb-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-navy-500">
                    Workspace Snapshot
                  </p>
                  <p className="text-lg font-bold text-navy-950 mt-0.5">
                    Professional Annual Plan
                  </p>
                </div>
                <span className="status-badge status-badge--lime">Active</span>
              </div>
              <div className="grid grid-cols-3 gap-4 text-center">
                <div className="rounded-[10px] bg-[var(--bg-subtle)] p-3.5">
                  <p className="text-xs text-navy-500">Projects</p>
                  <p className="text-lg font-bold text-navy-950 mt-1">Unlimited</p>
                </div>
                <div className="rounded-[10px] bg-[var(--bg-subtle)] p-3.5">
                  <p className="text-xs text-navy-500">Storage</p>
                  <p className="text-lg font-bold text-navy-950 mt-1">50 GB</p>
                </div>
                <div className="rounded-[10px] bg-[var(--bg-subtle)] p-3.5">
                  <p className="text-xs text-navy-500">Annual Savings</p>
                  <p className="text-lg font-bold text-[var(--accent-lime-ink)] mt-1">₹2,400</p>
                </div>
              </div>
              <p className="text-xs text-navy-500">
                Illustrative workspace preview. Sign in to view live account subscription telemetry.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="py-16" aria-labelledby="features-heading">
        <div className="container">
          <div className="section-header mb-12">
            <span className="section-eyebrow">Core Capabilities</span>
            <h2 id="features-heading" className="section-title">
              Everything required to run predictable product operations
            </h2>
            <p className="section-subtitle">
              Designed around clear tiers, clean billing records, and zero unnecessary friction.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {CORE_FEATURES.map(({ icon: Icon, title, description }) => (
              <article key={title} className="surface-card p-6 space-y-3">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] bg-[var(--accent-lime-soft)] border border-[var(--accent-lime-border)] text-[var(--accent-lime-ink)]">
                  <Icon size={20} />
                </div>
                <h3 className="text-lg font-bold text-navy-950">{title}</h3>
                <p className="text-sm text-navy-600 leading-relaxed">{description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 bg-[var(--bg-elevated)] border-y border-[rgba(17,28,51,0.08)]">
        <div className="container">
          <div className="section-header mb-10">
            <span className="section-eyebrow">Pricing Preview</span>
            <h2 className="section-title">Three transparent plans that scale with you</h2>
            <p className="section-subtitle">
              Save 25% with annual billing on Professional and Business tiers.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            <div className="surface-card p-6 flex flex-col justify-between">
              <div>
                <p className="text-sm font-bold text-navy-900">Starter</p>
                <p className="text-3xl font-extrabold text-navy-950 mt-2">
                  ₹0 <span className="text-sm font-medium text-navy-500">/ month</span>
                </p>
                <p className="text-sm text-navy-600 mt-2">
                  3 projects, basic task management, 1 GB storage, and community support.
                </p>
              </div>
              <Link to="/pricing" className="btn btn-secondary btn-full mt-6">
                View Starter details
              </Link>
            </div>

            <div className="surface-card p-6 flex flex-col justify-between border-navy-900 shadow-md">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-navy-900">Professional</p>
                  <span className="status-badge status-badge--lime">Most Popular</span>
                </div>
                <p className="text-3xl font-extrabold text-navy-950 mt-2">
                  ₹799 <span className="text-sm font-medium text-navy-500">/ month</span>
                </p>
                <p className="text-xs font-semibold text-[var(--accent-lime-ink)] mt-1">
                  ₹599/mo equivalent billed annually (₹7,188/yr)
                </p>
                <p className="text-sm text-navy-600 mt-2">
                  Unlimited projects, 50 GB storage, advanced analytics, priority support, 10 members.
                </p>
              </div>
              <Link to="/pricing" className="btn btn-accent btn-full mt-6">
                Compare Professional
              </Link>
            </div>

            <div className="surface-card p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-navy-900">Business</p>
                  <span className="status-badge status-badge--info">Best Value</span>
                </div>
                <p className="text-3xl font-extrabold text-navy-950 mt-2">
                  ₹1,499 <span className="text-sm font-medium text-navy-500">/ month</span>
                </p>
                <p className="text-xs font-semibold text-[var(--accent-lime-ink)] mt-1">
                  ₹1,124/mo equivalent billed annually (₹13,488/yr)
                </p>
                <p className="text-sm text-navy-600 mt-2">
                  Unlimited team members, 500 GB storage, custom workflows, dedicated support, reports.
                </p>
              </div>
              <Link to="/pricing" className="btn btn-primary btn-full mt-6">
                Explore Business
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="testimonials-section" aria-labelledby="testimonials-heading">
        <div className="container">
          <div className="section-header mb-12">
            <span className="section-eyebrow">Customer Perspectives</span>
            <h2 id="testimonials-heading" className="section-title">
              How product teams structure work in Planora
            </h2>
            <p className="section-subtitle">
              Illustrative examples demonstrating how growing teams adopt Planora plans.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {ILLUSTRATIVE_TESTIMONIALS.map((item) => (
              <blockquote key={item.name} className="surface-card p-6 flex flex-col justify-between gap-5">
                <p className="text-sm text-navy-800 leading-relaxed">“{item.quote}”</p>
                <footer className="pt-4 border-t border-[rgba(17,28,51,0.08)]">
                  <p className="text-sm font-bold text-navy-950">{item.name}</p>
                  <p className="text-xs text-navy-500 mt-0.5">{item.role}</p>
                  <span className="inline-block mt-2 text-xs font-semibold text-[var(--accent-lime-ink)]">
                    {item.plan}
                  </span>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16" aria-labelledby="cta-heading">
        <div className="container">
          <div className="rounded-[14px] bg-navy-900 px-6 py-12 sm:px-12 text-center text-[var(--text-on-dark)] shadow-md">
            <h2 id="cta-heading" className="text-2xl sm:text-3xl font-bold text-[var(--text-on-dark)]">
              Ready to bring clarity to your next release?
            </h2>
            <p className="mt-3 max-w-xl mx-auto text-sm sm:text-base text-[#cbd5e1]">
              Create your free Starter workspace in seconds or explore annual savings on Professional
              and Business subscriptions.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link to="/register" className="btn btn-accent">
                Create free account
              </Link>
              <Link
                to="/pricing"
                className="btn bg-white/10 text-white border border-white/20 hover:bg-white/15"
              >
                Compare all plans
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
