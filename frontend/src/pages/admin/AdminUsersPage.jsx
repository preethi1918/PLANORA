import { useCallback, useEffect, useState } from 'react';
import { Eye, RefreshCw, Search, ShieldAlert, UserCheck, X } from 'lucide-react';
import { adminService } from '../../services/adminService.js';
import { useAuth } from '../../hooks/useAuth.js';
import { formatInr } from '../../utils/pricing.js';
import { formatDate, formatDateTime } from '../../utils/format.js';
import Alert from '../../components/ui/Alert.jsx';
import Badge from '../../components/ui/Badge.jsx';
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx';
import Spinner from '../../components/ui/Spinner.jsx';

const STATUS_FILTERS = ['ALL', 'ACTIVE', 'SUSPENDED'];

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(0);
  const [pageData, setPageData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState(null);

  // User details modal
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState('');
  const [userDetails, setUserDetails] = useState(null);

  // Status update confirmation
  const [statusTarget, setStatusTarget] = useState(null);

  const loadUsers = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setLoading(true);
    }
    setError('');
    try {
      const data = await adminService.listUsers({
        search: appliedSearch,
        status: statusFilter,
        page,
        size: 15,
      });
      setPageData(data);
    } catch (err) {
      setError(err.message || 'Unable to load platform users.');
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, [appliedSearch, statusFilter, page]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  useEffect(() => {
    if (!detailsOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setDetailsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [detailsOpen]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(0);
    setAppliedSearch(searchInput.trim());
  };

  const handleOpenDetails = async (userId) => {
    setDetailsOpen(true);
    setDetailsLoading(true);
    setDetailsError('');
    setUserDetails(null);
    try {
      const data = await adminService.getUserDetails(userId);
      setUserDetails(data);
    } catch (err) {
      setDetailsError(err.message || 'Unable to load user details.');
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleConfirmStatusChange = async () => {
    if (!statusTarget) return;
    const nextStatus = statusTarget.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    setActionLoading(true);
    setFeedback(null);
    try {
      const updated = await adminService.updateUserStatus(statusTarget.id, nextStatus);
      setFeedback({
        tone: 'success',
        message: `${updated.fullName} is now ${updated.status}.`,
      });
      setStatusTarget(null);
      await loadUsers({ silent: true });
      if (userDetails?.user?.id === updated.id) {
        setUserDetails((prev) => (prev ? { ...prev, user: updated } : prev));
      }
    } catch (err) {
      setFeedback({ tone: 'error', message: err.message });
      setStatusTarget(null);
    } finally {
      setActionLoading(false);
    }
  };

  const users = pageData?.content || [];

  return (
    <div className="space-y-6">
      <div className="surface-card p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent-lime-ink)]">
            Customer Directory
          </p>
          <h1 className="text-2xl font-bold text-navy-950 mt-0.5">User Management</h1>
          <p className="text-sm text-navy-600 mt-1">
            Search customer accounts, inspect billing activity, and enforce access status.
          </p>
        </div>
        <button type="button" onClick={() => loadUsers()} className="btn btn-secondary btn-sm self-start">
          <RefreshCw size={14} />
          Refresh
        </button>
      </div>

      {feedback && (
        <Alert
          tone={feedback.tone}
          message={feedback.message}
          onClose={() => setFeedback(null)}
        />
      )}

      <div className="surface-card p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <form onSubmit={handleSearchSubmit} className="flex flex-wrap gap-2 flex-1 max-w-md">
            <label htmlFor="admin-user-search" className="sr-only">
              Search users by name or email
            </label>
            <div className="relative flex-1 min-w-[200px]">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-400 pointer-events-none"
              />
              <input
                id="admin-user-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by name or email..."
                className="form-input pl-9 w-full"
              />
            </div>
            <button type="submit" className="btn btn-primary btn-sm">
              Search
            </button>
          </form>

          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter users by status">
            {STATUS_FILTERS.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setStatusFilter(st);
                  setPage(0);
                }}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  statusFilter === st
                    ? 'bg-navy-900 text-white'
                    : 'bg-[var(--bg-subtle)] text-navy-600 hover:text-navy-950'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="py-10 flex justify-center">
            <Spinner label="Loading user directory..." />
          </div>
        ) : error ? (
          <div className="space-y-3">
            <Alert tone="error" title="Failed to load users" message={error} />
            <button type="button" onClick={() => loadUsers()} className="btn btn-secondary btn-sm">
              Retry
            </button>
          </div>
        ) : users.length === 0 ? (
          <div className="rounded-[10px] border border-dashed border-[rgba(17,28,51,0.16)] p-8 text-center text-sm text-navy-500">
            No user accounts matched the current search or status filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[rgba(17,28,51,0.1)] text-xs uppercase tracking-wider text-navy-500">
                  <th className="py-2.5 pr-4">User</th>
                  <th className="py-2.5 pr-4">Role</th>
                  <th className="py-2.5 pr-4">Active Plan</th>
                  <th className="py-2.5 pr-4">Total Spent</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 pr-4">Joined</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(17,28,51,0.06)]">
                {users.map((u) => {
                  const isSelf = currentUser?.id === u.id;
                  return (
                    <tr key={u.id}>
                      <td className="py-3 pr-4">
                        <p className="font-semibold text-navy-950">{u.fullName}</p>
                        <p className="text-xs text-navy-500">{u.email}</p>
                      </td>
                      <td className="py-3 pr-4">
                        <Badge status={u.role} />
                      </td>
                      <td className="py-3 pr-4 text-navy-800">
                        {u.activePlanName || <span className="text-navy-400">None</span>}
                      </td>
                      <td className="py-3 pr-4 font-semibold text-navy-950">
                        {formatInr(u.totalSpentInr ?? 0)}
                      </td>
                      <td className="py-3 pr-4">
                        <Badge status={u.status} />
                      </td>
                      <td className="py-3 pr-4 text-xs text-navy-500">
                        {formatDate(u.createdAt)}
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleOpenDetails(u.id)}
                            className="btn btn-secondary btn-sm"
                          >
                            <Eye size={13} />
                            Details
                          </button>
                          <button
                            type="button"
                            disabled={isSelf}
                            title={isSelf ? 'Cannot suspend your own account' : undefined}
                            onClick={() => setStatusTarget(u)}
                            className={`btn btn-sm ${
                              u.status === 'ACTIVE' ? 'btn-ghost text-red-700' : 'btn-primary'
                            }`}
                          >
                            {u.status === 'ACTIVE' ? (
                              <>
                                <ShieldAlert size={13} />
                                Suspend
                              </>
                            ) : (
                              <>
                                <UserCheck size={13} />
                                Activate
                              </>
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {pageData && pageData.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-[rgba(17,28,51,0.08)] pt-4 text-xs text-navy-600">
            <span>
              Page {pageData.page + 1} of {pageData.totalPages} ({pageData.totalElements} users)
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={pageData.page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="btn btn-secondary btn-sm"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={pageData.last}
                onClick={() => setPage((p) => p + 1)}
                className="btn btn-secondary btn-sm"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* User Details Modal */}
      {detailsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/50 px-4 py-6 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-user-details-title"
        >
          <div className="surface-card w-full max-w-2xl max-h-[85vh] overflow-y-auto p-6 space-y-5 shadow-lg">
            <div className="flex items-start justify-between gap-3 border-b border-[rgba(17,28,51,0.08)] pb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent-lime-ink)]">
                  Account Inspection
                </p>
                <h2 id="admin-user-details-title" className="text-xl font-bold text-navy-950 mt-0.5">
                  {userDetails?.user?.fullName || 'User Details'}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close user details"
                onClick={() => setDetailsOpen(false)}
                className="rounded p-1.5 text-navy-500 hover:bg-[var(--bg-subtle)] hover:text-navy-900"
              >
                <X size={18} />
              </button>
            </div>

            {detailsLoading ? (
              <div className="py-8 flex justify-center">
                <Spinner label="Loading user account history..." />
              </div>
            ) : detailsError ? (
              <Alert tone="error" message={detailsError} />
            ) : userDetails ? (
              <div className="space-y-5 text-sm">
                <dl className="grid gap-3 sm:grid-cols-2 rounded-[10px] border border-[rgba(17,28,51,0.08)] bg-[var(--bg-elevated)] p-4">
                  <div>
                    <dt className="text-xs text-navy-500">Email</dt>
                    <dd className="font-semibold text-navy-950">{userDetails.user.email}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-navy-500">Account Status</dt>
                    <dd className="mt-0.5">
                      <Badge status={userDetails.user.status} />
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-navy-500">Company / Title</dt>
                    <dd className="text-navy-800">
                      {[userDetails.user.company, userDetails.user.jobTitle]
                        .filter(Boolean)
                        .join(' · ') || 'Not specified'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-navy-500">Lifetime Revenue</dt>
                    <dd className="font-bold text-navy-950">
                      {formatInr(userDetails.user.totalSpentInr ?? 0)}
                    </dd>
                  </div>
                </dl>

                <div className="space-y-2">
                  <h3 className="font-bold text-navy-950">
                    Subscriptions ({userDetails.subscriptions?.length ?? 0})
                  </h3>
                  {userDetails.subscriptions?.length ? (
                    <ul className="space-y-2">
                      {userDetails.subscriptions.map((sub) => (
                        <li
                          key={sub.id}
                          className="flex items-center justify-between gap-3 rounded-[10px] border border-[rgba(17,28,51,0.08)] px-3.5 py-2.5"
                        >
                          <div>
                            <p className="font-semibold text-navy-950">
                              {sub.plan?.name} ({sub.billingCycle})
                            </p>
                            <p className="text-xs text-navy-500">
                              {formatDate(sub.startDate || sub.createdAt)} · {formatInr(sub.amountInr)}
                            </p>
                          </div>
                          <Badge status={sub.status} />
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-navy-500">No subscriptions created yet.</p>
                  )}
                </div>

                <div className="space-y-2">
                  <h3 className="font-bold text-navy-950">
                    Payments ({userDetails.payments?.length ?? 0})
                  </h3>
                  {userDetails.payments?.length ? (
                    <ul className="space-y-2">
                      {userDetails.payments.map((pay) => (
                        <li
                          key={pay.id}
                          className="flex items-center justify-between gap-3 rounded-[10px] border border-[rgba(17,28,51,0.08)] px-3.5 py-2.5"
                        >
                          <div>
                            <p className="font-mono text-xs text-navy-900">{pay.transactionId}</p>
                            <p className="text-xs text-navy-500">
                              {pay.planName} · {formatDateTime(pay.paidAt || pay.createdAt)}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-navy-950">
                              {formatInr(pay.amountInr)}
                            </span>
                            <Badge status={pay.status} />
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-navy-500">No payment orders recorded yet.</p>
                  )}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(statusTarget)}
        title={
          statusTarget?.status === 'ACTIVE'
            ? 'Suspend User Account'
            : 'Reactivate User Account'
        }
        message={
          statusTarget
            ? statusTarget.status === 'ACTIVE'
              ? `Suspending ${statusTarget.fullName} (${statusTarget.email}) will block future logins and protected API requests until reactivated.`
              : `Reactivating ${statusTarget.fullName} (${statusTarget.email}) will restore dashboard and API access.`
            : ''
        }
        confirmLabel={statusTarget?.status === 'ACTIVE' ? 'Confirm Suspend' : 'Confirm Activate'}
        cancelLabel="Cancel"
        loading={actionLoading}
        onConfirm={handleConfirmStatusChange}
        onCancel={() => setStatusTarget(null)}
      />
    </div>
  );
}
