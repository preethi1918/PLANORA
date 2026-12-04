import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App.jsx';
import { AuthProvider } from '../context/AuthContext.jsx';
import apiClient, { tokenStorage } from '../services/api.js';

function renderAdminPlans() {
  return render(
    <MemoryRouter initialEntries={['/admin/plans']}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>
  );
}

const ADMIN_USER = {
  id: 1,
  fullName: 'Planora Platform Admin',
  email: 'admin@planora.in',
  role: 'ADMIN',
  roles: ['ROLE_ADMIN', 'ROLE_USER'],
  status: 'ACTIVE',
};

const INITIAL_PLANS = [
  {
    id: 2,
    code: 'PROFESSIONAL',
    name: 'Professional',
    description: 'For product teams',
    monthlyPriceInr: 799,
    yearlyMonthlyEquivalentInr: 599,
    yearlyTotalInr: 7188,
    maxProjects: 'Unlimited',
    maxMembers: '15 members',
    storageGb: 50,
    supportTier: 'Priority Email',
    badgeText: 'Most Popular',
    featured: true,
    active: true,
    displayOrder: 2,
    features: ['Unlimited projects', '50 GB storage'],
  },
];

describe('Planora Admin Plan Management & Analytics', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    tokenStorage.setToken('admin-jwt-token');
    tokenStorage.setUser(ADMIN_USER);
  });

  it('displays analytics, creates a new plan, and toggles plan availability', async () => {
    const user = userEvent.setup();
    let currentPlans = [...INITIAL_PLANS];

    vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({ data: { success: true, data: ADMIN_USER } });
      }
      if (url === '/admin/plans') {
        return Promise.resolve({ data: { success: true, data: currentPlans } });
      }
      if (url === '/admin/analytics') {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              totalRevenueInr: 15980,
              monthlyRecurringRevenueInr: 7990,
              averageOrderValueInr: 799,
              paymentSuccessRatePercent: 95.0,
              totalPlans: currentPlans.length,
              activePlans: currentPlans.filter((p) => p.active).length,
              totalSubscriptions: 12,
              activeSubscriptions: 10,
              planBreakdown: [
                {
                  planId: 2,
                  planCode: 'PROFESSIONAL',
                  planName: 'Professional',
                  active: true,
                  activeSubscriptions: 10,
                  totalSubscriptions: 12,
                  estimatedMrrInr: 7990,
                  verifiedRevenueInr: 15980,
                },
              ],
              paymentStatusBreakdown: [
                { status: 'SUCCESS', count: 20, totalAmountInr: 15980 },
              ],
            },
          },
        });
      }
      if (url === '/admin/subscriptions') {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              content: [
                {
                  id: 70,
                  userName: 'Ananya Sen',
                  userEmail: 'ananya@planora.in',
                  plan: INITIAL_PLANS[0],
                  billingCycle: 'MONTHLY',
                  amountInr: 799,
                  status: 'ACTIVE',
                  startDate: '2026-11-20T10:00:00Z',
                },
              ],
              page: 0,
              size: 10,
              totalElements: 1,
              totalPages: 1,
              last: true,
            },
          },
        });
      }
      return Promise.reject(new Error('Unexpected GET ' + url));
    });

    const postSpy = vi.spyOn(apiClient, 'post').mockImplementation((url, payload) => {
      if (url === '/admin/plans') {
        const created = { id: 9, ...payload };
        currentPlans = [...currentPlans, created];
        return Promise.resolve({ data: { success: true, data: created } });
      }
      return Promise.reject(new Error('Unexpected POST ' + url));
    });

    const patchSpy = vi.spyOn(apiClient, 'patch').mockImplementation((url, payload) => {
      if (url === '/admin/plans/2/availability') {
        currentPlans = currentPlans.map((p) =>
          p.id === 2 ? { ...p, active: payload.active } : p
        );
        return Promise.resolve({
          data: { success: true, data: currentPlans.find((p) => p.id === 2) },
        });
      }
      return Promise.reject(new Error('Unexpected PATCH ' + url));
    });

    renderAdminPlans();

    expect(
      await screen.findByRole('heading', { name: /plans, subscriptions & analytics/i })
    ).toBeInTheDocument();
    expect(screen.getByText('95%')).toBeInTheDocument();
    expect(screen.getByText('Ananya Sen')).toBeInTheDocument();

    // Create a new Enterprise plan via modal
    await user.click(screen.getByRole('button', { name: /create plan/i }));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText(/plan code/i), 'ENTERPRISE');
    await user.type(within(dialog).getByLabelText(/plan name/i), 'Enterprise');
    await user.type(within(dialog).getByLabelText(/^description$/i), 'Custom enterprise SLA');
    await user.click(within(dialog).getByRole('button', { name: /^create plan$/i }));

    expect(postSpy).toHaveBeenCalledWith(
      '/admin/plans',
      expect.objectContaining({ code: 'ENTERPRISE', name: 'Enterprise' })
    );
    expect(await screen.findByText(/plan enterprise created successfully/i)).toBeInTheDocument();

    // Toggle Professional plan availability off
    const disableButtons = screen.getAllByRole('button', { name: /disable/i });
    await user.click(disableButtons[0]);
    expect(patchSpy).toHaveBeenCalledWith('/admin/plans/2/availability', { active: false });
  });
});
