import { Link } from 'react-router-dom';
import {
  Activity,
  CheckCircle2,
  FileSpreadsheet,
  FolderKanban,
  Lock,
  Settings2,
  Shield,
} from 'lucide-react';

const FEATURE_GROUPS = [
  {
    icon: FolderKanban,
    category: 'Workspaces & Delivery',
    title: 'Projects & Task Management',
    summary:
      'Keep milestones, task owners, and release timelines organized without bloated project boards.',
    points: [
      'Up to 3 active projects on Starter; unlimited on Professional & Business',
      'Structured task states, priorities, and release checkpoints',
      '1 GB to 500 GB workspace attachment storage',
    ],
  },
  {
    icon: Activity,
    category: 'Visibility',
    title: 'Advanced Analytics & Performance Reports',
    summary:
      'Understand team throughput, plan utilization, and billing metrics from a single dashboard.',
    points: [
      'Delivery velocity and milestone completion trends',
      'Storage and seat utilization tracking',
      'Executive performance reports on Business plans',
    ],
  },
  {
    icon: Settings2,
    category: 'Automation',
    title: 'Custom Workflows',
    summary:
      'Model approval stages and handoff checklists tailored to engineering, QA, and operations.',
    points: [
      'Configurable workflow templates across multi-team orgs',
      'Role-scoped stage transitions and audit trail',
      'Clean alignment with release readiness gates',
    ],
  },
  {
    icon: Shield,
    category: 'Access Control',
    title: 'Advanced Permissions & Security',
    summary:
      'Protect workspace data and billing actions with strict JWT authentication and role boundaries.',
    points: [
      'BCrypt credential hashing and stateless JWT authorization',
      'Separate USER and ADMIN control planes',
      'Fine-grained team permissions for Business workspaces',
    ],
  },
  {
    icon: FileSpreadsheet,
    category: 'Billing Engine',
    title: 'Lifecycle Subscriptions & PDF Invoices',
    summary:
      'Switch between monthly and yearly cycles, upgrade or downgrade cleanly, and download PDF invoices.',
    points: [
      'Instant annual savings calculation (25% off)',
      'Server-verified checkout before paid plan activation',
      'Downloadable PDF invoices and full billing history',
    ],
  },
  {
    icon: Lock,
    category: 'Reliability',
    title: 'Audit-Ready History',
    summary:
      'Every subscription activation, upgrade, downgrade, and cancellation is logged chronologically.',
    points: [
      'Immutable subscription history trail per user',
      'Duplicate payment and duplicate active plan protection',
      'Dedicated onboarding and priority SLA options',
    ],
  },
];

export default function FeaturesPage() {
  return (
    <section className="py-16">
      <div className="container">
        <div className="section-header mb-14">
          <span className="section-eyebrow">Platform Features</span>
          <h1 className="hero-title text-3xl sm:text-4xl">
            Purpose-built capabilities from first project to enterprise scale
          </h1>
          <p className="section-subtitle">
            Every Planora tier focuses on clarity, reliable billing, and predictable team growth.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {FEATURE_GROUPS.map(({ icon: Icon, category, title, summary, points }) => (
            <article key={title} className="surface-card p-7 space-y-4">
              <div className="flex items-center gap-3">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] bg-[var(--accent-lime-soft)] border border-[var(--accent-lime-border)] text-[var(--accent-lime-ink)]">
                  <Icon size={20} />
                </div>
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-navy-500">
                    {category}
                  </span>
                  <h2 className="text-xl font-bold text-navy-950">{title}</h2>
                </div>
              </div>
              <p className="text-sm text-navy-600 leading-relaxed">{summary}</p>
              <ul className="space-y-2 pt-1">
                {points.map((point) => (
                  <li key={point} className="flex items-start gap-2.5 text-sm text-navy-800">
                    <CheckCircle2
                      size={16}
                      className="mt-0.5 shrink-0 text-[var(--accent-lime-ink)]"
                    />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>

        <div className="mt-12 text-center">
          <Link to="/pricing" className="btn btn-primary">
            See plans and compare features
          </Link>
        </div>
      </div>
    </section>
  );
}
