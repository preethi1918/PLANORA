import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Edit3,
  Plus,
  RefreshCw,
  Search,
  ToggleLeft,
  ToggleRight,
  X,
} from 'lucide-react';
import { adminService } from '../../services/adminService.js';
import { formatInr } from '../../utils/pricing.js';
import { formatDate } from '../../utils/format.js';
import Alert from '../../components/ui/Alert.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Spinner from '../../components/ui/Spinner.jsx';

const SUB_STATUS_FILTERS = ['ALL', 'ACTIVE', 'PENDING', 'CANCELLED', 'EXPIRED'];

const EMPTY_PLAN_FORM = {
  code: '',
  name: '',
  description: '',
  monthlyPriceInr: 0,
  yearlyMonthlyEquivalentInr: 0,
  yearlyTotalInr: 0,
  maxProjects: '10 projects',
  maxMembers: '5 members',
  storageGb: 10,
  supportTier: 'Priority Email',
  badgeText: '',
  featured: false,
  active: true,
  displayOrder: 4,
  featuresText: 'Core platform features\nRole-based permissions',
};

export default function AdminPlansAnalyticsPage() {
  const [plans, setPlans] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [subPageData, setSubPageData] = useState(null);
  const [subSearchInput, setSubSearchInput] = useState('');
  const [subAppliedSearch, setSubAppliedSearch] = useState('');
  const [subStatusFilter, setSubStatusFilter] = useState('ALL');
  const [subPage, setSubPage] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [saving, setSaving] = useState(false);

  // Plan create/edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPlanId, setEditingPlanId] = useState(null);
  const [planForm, setPlanForm] = useState(EMPTY_PLAN_FORM);
  const [formError, setFormError] = useState('');

  const loadAll = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setLoading(true);
    }
    setError('');
    try {
      const [plansData, analyticsData, subsData] = await Promise.all([
        adminService.listPlans(),
        adminService.getAnalytics(),
        adminService.listSubscriptions({
          search: subAppliedSearch,
          status: subStatusFilter,
          page: subPage,
          size: 10,
        }),
      ]);
      setPlans(plansData);
      setAnalytics(analyticsData);
      setSubPageData(subsData);
    } catch (err) {
      setError(err.message || 'Unable to load plans and analytics.');
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, [subAppliedSearch, subStatusFilter, subPage]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (!modalOpen || saving) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [modalOpen, saving]);

  const openCreateModal = () => {
    setEditingPlanId(null);
    setPlanForm(EMPTY_PLAN_FORM);
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (plan) => {
    setEditingPlanId(plan.id);
    setPlanForm({
      code: plan.code || '',
      name: plan.name || '',
      description: plan.description || '',
      monthlyPriceInr: plan.monthlyPriceInr ?? 0,
      yearlyMonthlyEquivalentInr: plan.yearlyMonthlyEquivalentInr ?? 0,
      yearlyTotalInr: plan.yearlyTotalInr ?? 0,
      maxProjects: plan.maxProjects || '',
      maxMembers: plan.maxMembers || '',
      storageGb: plan.storageGb ?? 1,
      supportTier: plan.supportTier || '',
      badgeText: plan.badgeText || '',
      featured: Boolean(plan.featured),
      active: Boolean(plan.active),
      displayOrder: plan.displayOrder ?? 0,
      featuresText: Array.isArray(plan.features) ? plan.features.join('\n') : '',
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSavePlan = async (e) => {
    e.preventDefault();
    setFormError('');
    const features = planForm.featuresText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    if (!planForm.code.trim() || !planForm.name.trim() || !planForm.description.trim()) {
      setFormError('Code, plan name, and description are required.');
      return;
    }
    if (features.length === 0) {
      setFormError('Enter at least one feature (one per line).');
      return;
    }

    const payload = {
      code: planForm.code.trim().toUpperCase(),
      name: planForm.name.trim(),
      description: planForm.description.trim(),
      monthlyPriceInr: Number(planForm.monthlyPriceInr),
      yearlyMonthlyEquivalentInr: Number(planForm.yearlyMonthlyEquivalentInr),
      yearlyTotalInr: Number(planForm.yearlyTotalInr),
      maxProjects: planForm.maxProjects.trim(),
      maxMembers: planForm.maxMembers.trim(),
      storageGb: Number(planForm.storageGb),
      supportTier: planForm.supportTier.trim(),
      badgeText: planForm.badgeText.trim() || null,
      featured: Boolean(planForm.featured),
      active: Boolean(planForm.active),
      displayOrder: Number(planForm.displayOrder),
      features,
    };

    setSaving(true);
    try {
      if (editingPlanId) {
        const updated = await adminService.updatePlan(editingPlanId, payload);
        setFeedback({ tone: 'success', message: `Plan ${updated.name} updated successfully.` });
      } else {
        const created = await adminService.createPlan(payload);
        setFeedback({ tone: 'success', message: `Plan ${created.name} created successfully.` });
      }
      setModalOpen(false);
      await loadAll({ silent: true });
    } catch (err) {
      setFormError(err.message || 'Unable to save pricing plan.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAvailability = async (plan) => {
    setFeedback(null);
    setSaving(true);
    try {
      const updated = await adminService.updatePlanAvailability(plan.id, !plan.active);
      setFeedback({
        tone: 'success',
        message: `${updated.name} is now ${updated.active ? 'active on' : 'hidden from'} the public catalog.`,
      });
      await loadAll({ silent: true });
    } catch (err) {
      setFeedback({ tone: 'error', message: err.message });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="surface-card p-10 flex items-center justify-center">
        <Spinner label="Loading plans, subscriptions, and analytics..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="surface-card p-6 space-y-4">
        <Alert tone="error" title="Failed to load admin plans & analytics" message={error} />
        <button type="button" onClick={() => loadAll()} className="btn btn-secondary btn-sm">
          <RefreshCw size={14} />
          Retry
        </button>
      </div>
    );
  }

  const planBreakdown = analytics?.planBreakdown || [];
  const paymentBreakdown = analytics?.paymentStatusBreakdown || [];
  const subscriptions = subPageData?.content || [];

  return (
    <div className="space-y-6">
      <div className="surface-card p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent-lime-ink)]">
            Catalog & Revenue Intelligence
          </p>
          <h1 className="text-2xl font-bold text-navy-950 mt-0.5">
            Plans, Subscriptions & Analytics
          </h1>
          <p className="text-sm text-navy-600 mt-1">
            Manage SaaS pricing tiers, toggle catalog availability, inspect subscriptions, and track revenue.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => loadAll()} className="btn btn-secondary btn-sm">
            <RefreshCw size={14} />
            Refresh
          </button>
          <button type="button" onClick={openCreateModal} className="btn btn-primary btn-sm">
            <Plus size={14} />
            Create Plan
          </button>
        </div>
      </div>

      {feedback && (
        <Alert
          tone={feedback.tone}
          message={feedback.message}
          onClose={() => setFeedback(null)}
        />
      )}

      {/* Analytics KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="surface-card p-5 space-y-1">
          <p className="text-xs font-semibold uppercase text-navy-500">Total Verified Revenue</p>
          <p className="text-2xl font-extrabold text-navy-950">
            {formatInr(analytics?.totalRevenueInr ?? 0)}
          </p>
        </div>
        <div className="surface-card p-5 space-y-1">
          <p className="text-xs font-semibold uppercase text-navy-500">Estimated MRR</p>
          <p className="text-2xl font-extrabold text-navy-950">
            {formatInr(analytics?.monthlyRecurringRevenueInr ?? 0)}
          </p>
        </div>
        <div className="surface-card p-5 space-y-1">
          <p className="text-xs font-semibold uppercase text-navy-500">Average Order Value</p>
          <p className="text-2xl font-extrabold text-navy-950">
            {formatInr(analytics?.averageOrderValueInr ?? 0)}
          </p>
        </div>
        <div className="surface-card p-5 space-y-1">
          <p className="text-xs font-semibold uppercase text-navy-500">Payment Success Rate</p>
          <p className="text-2xl font-extrabold text-navy-950">
            {analytics?.paymentSuccessRatePercent ?? 0}%
          </p>
        </div>
      </div>

      {/* Plan Performance & Payment Distribution */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="surface-card p-6 space-y-4 lg:col-span-2">
          <div className="flex items-center gap-2">
            <BarChart3 size={18} className="text-[var(--accent-lime-ink)]" />
            <h2 className="text-lg font-bold text-navy-950">Revenue & Subscribers by Plan</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[rgba(17,28,51,0.1)] text-xs uppercase tracking-wider text-navy-500">
                  <th className="py-2 pr-4">Plan</th>
                  <th className="py-2 pr-4">Active Subs</th>
                  <th className="py-2 pr-4">Total Subs</th>
                  <th className="py-2 pr-4">Est. MRR</th>
                  <th className="py-2">Verified Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(17,28,51,0.06)]">
                {planBreakdown.map((item) => (
                  <tr key={item.planId}>
                    <td className="py-2.5 pr-4 font-semibold text-navy-950">
                      {item.planName}{' '}
                      <span className="text-xs font-mono text-navy-400">({item.planCode})</span>
                    </td>
                    <td className="py-2.5 pr-4">{item.activeSubscriptions}</td>
                    <td className="py-2.5 pr-4">{item.totalSubscriptions}</td>
                    <td className="py-2.5 pr-4 font-medium">
                      {formatInr(item.estimatedMrrInr)}
                    </td>
                    <td className="py-2.5 font-semibold text-navy-950">
                      {formatInr(item.verifiedRevenueInr)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="surface-card p-6 space-y-4">
          <h2 className="text-lg font-bold text-navy-950">Payment Status Breakdown</h2>
          {paymentBreakdown.length === 0 ? (
            <p className="text-xs text-navy-500">No payments recorded yet.</p>
          ) : (
            <ul className="space-y-2.5 text-sm">
              {paymentBreakdown.map((item) => (
                <li
                  key={item.status}
                  className="flex items-center justify-between rounded-[10px] border border-[rgba(17,28,51,0.08)] px-3.5 py-2.5"
                >
                  <div className="flex items-center gap-2">
                    <Badge status={item.status} />
                    <span className="text-xs text-navy-500">{item.count} orders</span>
                  </div>
                  <span className="font-semibold text-navy-950">
                    {formatInr(item.totalAmountInr)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Plans Management Table */}
      <div className="surface-card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-navy-950">Pricing Plans ({plans.length})</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[rgba(17,28,51,0.1)] text-xs uppercase tracking-wider text-navy-500">
                <th className="py-2.5 pr-4">Plan</th>
                <th className="py-2.5 pr-4">Monthly</th>
                <th className="py-2.5 pr-4">Yearly Total</th>
                <th className="py-2.5 pr-4">Availability</th>
                <th className="py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[rgba(17,28,51,0.06)]">
              {plans.map((p) => (
                <tr key={p.id}>
                  <td className="py-3 pr-4">
                    <p className="font-semibold text-navy-950">
                      {p.name} <span className="font-mono text-xs text-navy-400">({p.code})</span>
                    </p>
                    <p className="text-xs text-navy-500 line-clamp-1">{p.description}</p>
                  </td>
                  <td className="py-3 pr-4 font-semibold">{formatInr(p.monthlyPriceInr)}/mo</td>
                  <td className="py-3 pr-4">{formatInr(p.yearlyTotalInr)}/yr</td>
                  <td className="py-3 pr-4">
                    <Badge status={p.active ? 'ACTIVE' : 'CANCELLED'} />
                  </td>
                  <td className="py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditModal(p)}
                        className="btn btn-secondary btn-sm"
                      >
                        <Edit3 size={13} />
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleToggleAvailability(p)}
                        className="btn btn-ghost btn-sm"
                      >
                        {p.active ? (
                          <>
                            <ToggleRight size={15} className="text-[var(--accent-lime-ink)]" />
                            Disable
                          </>
                        ) : (
                          <>
                            <ToggleLeft size={15} className="text-navy-400" />
                            Enable
                          </>
                        )}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* All Customer Subscriptions */}
      <div className="surface-card p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-navy-950">All Subscriptions</h2>
            <p className="text-xs text-navy-500">
              Monitor active, pending, cancelled, and expired customer subscriptions.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setSubPage(0);
                setSubAppliedSearch(subSearchInput.trim());
              }}
              className="flex gap-2"
            >
              <label htmlFor="admin-sub-search" className="sr-only">
                Search subscriptions
              </label>
              <div className="relative">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-400 pointer-events-none"
                />
                <input
                  id="admin-sub-search"
                  type="search"
                  value={subSearchInput}
                  onChange={(e) => setSubSearchInput(e.target.value)}
                  placeholder="Customer or plan..."
                  className="form-input pl-8 text-xs"
                />
              </div>
              <button type="submit" className="btn btn-secondary btn-sm">
                Filter
              </button>
            </form>

            <div className="flex flex-wrap gap-1">
              {SUB_STATUS_FILTERS.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    setSubStatusFilter(st);
                    setSubPage(0);
                  }}
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                    subStatusFilter === st
                      ? 'bg-navy-900 text-white'
                      : 'bg-[var(--bg-subtle)] text-navy-600 hover:text-navy-950'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
        </div>

        {subscriptions.length === 0 ? (
          <div className="rounded-[10px] border border-dashed border-[rgba(17,28,51,0.16)] p-6 text-center text-sm text-navy-500">
            No subscriptions match the current filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[rgba(17,28,51,0.1)] text-xs uppercase tracking-wider text-navy-500">
                  <th className="py-2 pr-4">Customer</th>
                  <th className="py-2 pr-4">Plan</th>
                  <th className="py-2 pr-4">Cycle</th>
                  <th className="py-2 pr-4">Amount</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2">Started / Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(17,28,51,0.06)]">
                {subscriptions.map((sub) => (
                  <tr key={sub.id}>
                    <td className="py-2.5 pr-4">
                      <p className="font-semibold text-navy-950">{sub.userName}</p>
                      <p className="text-xs text-navy-500">{sub.userEmail}</p>
                    </td>
                    <td className="py-2.5 pr-4 font-medium">{sub.plan?.name}</td>
                    <td className="py-2.5 pr-4 text-xs text-navy-600">{sub.billingCycle}</td>
                    <td className="py-2.5 pr-4 font-semibold">{formatInr(sub.amountInr)}</td>
                    <td className="py-2.5 pr-4">
                      <Badge status={sub.status} />
                    </td>
                    <td className="py-2.5 text-xs text-navy-500">
                      {formatDate(sub.startDate || sub.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Plan Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/50 px-4 py-6 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="plan-editor-title"
        >
          <div className="surface-card w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-lg">
            <div className="flex items-start justify-between gap-3 border-b border-[rgba(17,28,51,0.08)] pb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent-lime-ink)]">
                  Catalog Configuration
                </p>
                <h2 id="plan-editor-title" className="text-xl font-bold text-navy-950 mt-0.5">
                  {editingPlanId ? 'Edit Pricing Plan' : 'Create Pricing Plan'}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close plan editor"
                onClick={() => setModalOpen(false)}
                className="rounded p-1.5 text-navy-500 hover:bg-[var(--bg-subtle)]"
              >
                <X size={18} />
              </button>
            </div>

            {formError && <Alert tone="error" message={formError} />}

            <form onSubmit={handleSavePlan} className="space-y-4 text-sm">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="plan-code" className="form-label">Plan Code</label>
                  <input
                    id="plan-code"
                    type="text"
                    required
                    value={planForm.code}
                    onChange={(e) => setPlanForm({ ...planForm, code: e.target.value })}
                    placeholder="ENTERPRISE"
                    className="form-input w-full uppercase"
                  />
                </div>
                <div>
                  <label htmlFor="plan-name" className="form-label">Plan Name</label>
                  <input
                    id="plan-name"
                    type="text"
                    required
                    value={planForm.name}
                    onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })}
                    placeholder="Enterprise"
                    className="form-input w-full"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="plan-description" className="form-label">Description</label>
                <textarea
                  id="plan-description"
                  rows={2}
                  required
                  value={planForm.description}
                  onChange={(e) => setPlanForm({ ...planForm, description: e.target.value })}
                  className="form-input w-full"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="plan-monthly" className="form-label">Monthly Price (INR)</label>
                  <input
                    id="plan-monthly"
                    type="number"
                    min="0"
                    required
                    value={planForm.monthlyPriceInr}
                    onChange={(e) =>
                      setPlanForm({ ...planForm, monthlyPriceInr: e.target.value })
                    }
                    className="form-input w-full"
                  />
                </div>
                <div>
                  <label htmlFor="plan-yearly-eq" className="form-label">Yearly Equiv./Mo (INR)</label>
                  <input
                    id="plan-yearly-eq"
                    type="number"
                    min="0"
                    required
                    value={planForm.yearlyMonthlyEquivalentInr}
                    onChange={(e) =>
                      setPlanForm({ ...planForm, yearlyMonthlyEquivalentInr: e.target.value })
                    }
                    className="form-input w-full"
                  />
                </div>
                <div>
                  <label htmlFor="plan-yearly-total" className="form-label">Yearly Total (INR)</label>
                  <input
                    id="plan-yearly-total"
                    type="number"
                    min="0"
                    required
                    value={planForm.yearlyTotalInr}
                    onChange={(e) => setPlanForm({ ...planForm, yearlyTotalInr: e.target.value })}
                    className="form-input w-full"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-4">
                <div>
                  <label htmlFor="plan-projects" className="form-label">Projects Limit</label>
                  <input
                    id="plan-projects"
                    type="text"
                    required
                    value={planForm.maxProjects}
                    onChange={(e) => setPlanForm({ ...planForm, maxProjects: e.target.value })}
                    className="form-input w-full"
                  />
                </div>
                <div>
                  <label htmlFor="plan-members" className="form-label">Members Limit</label>
                  <input
                    id="plan-members"
                    type="text"
                    required
                    value={planForm.maxMembers}
                    onChange={(e) => setPlanForm({ ...planForm, maxMembers: e.target.value })}
                    className="form-input w-full"
                  />
                </div>
                <div>
                  <label htmlFor="plan-storage" className="form-label">Storage (GB)</label>
                  <input
                    id="plan-storage"
                    type="number"
                    min="1"
                    required
                    value={planForm.storageGb}
                    onChange={(e) => setPlanForm({ ...planForm, storageGb: e.target.value })}
                    className="form-input w-full"
                  />
                </div>
                <div>
                  <label htmlFor="plan-order" className="form-label">Sort Order</label>
                  <input
                    id="plan-order"
                    type="number"
                    min="0"
                    required
                    value={planForm.displayOrder}
                    onChange={(e) => setPlanForm({ ...planForm, displayOrder: e.target.value })}
                    className="form-input w-full"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="plan-support" className="form-label">Support Tier</label>
                  <input
                    id="plan-support"
                    type="text"
                    required
                    value={planForm.supportTier}
                    onChange={(e) => setPlanForm({ ...planForm, supportTier: e.target.value })}
                    className="form-input w-full"
                  />
                </div>
                <div>
                  <label htmlFor="plan-badge" className="form-label">Badge Text (Optional)</label>
                  <input
                    id="plan-badge"
                    type="text"
                    value={planForm.badgeText}
                    onChange={(e) => setPlanForm({ ...planForm, badgeText: e.target.value })}
                    className="form-input w-full"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="plan-features" className="form-label">
                  Plan Features (one per line)
                </label>
                <textarea
                  id="plan-features"
                  rows={3}
                  required
                  value={planForm.featuresText}
                  onChange={(e) => setPlanForm({ ...planForm, featuresText: e.target.value })}
                  className="form-input w-full"
                />
              </div>

              <div className="flex flex-wrap gap-6 pt-1">
                <label className="inline-flex items-center gap-2 text-navy-800 font-medium">
                  <input
                    type="checkbox"
                    checked={planForm.active}
                    onChange={(e) => setPlanForm({ ...planForm, active: e.target.checked })}
                  />
                  Active in catalog
                </label>
                <label className="inline-flex items-center gap-2 text-navy-800 font-medium">
                  <input
                    type="checkbox"
                    checked={planForm.featured}
                    onChange={(e) => setPlanForm({ ...planForm, featured: e.target.checked })}
                  />
                  Highlight as featured plan
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[rgba(17,28,51,0.08)]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="btn btn-secondary btn-sm"
                >
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="btn btn-primary btn-sm">
                  {saving ? 'Saving...' : editingPlanId ? 'Save Changes' : 'Create Plan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
