import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App.jsx';
import { AuthProvider } from '../context/AuthContext.jsx';
import apiClient, { tokenStorage } from '../services/api.js';

function renderSubscriptionDashboard() {
  return render(
    <MemoryRouter initialEntries={['/dashboard/subscription']}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>
  );
}

const SAMPLE_USER = {
  id: 21,
  fullName: 'Rohan Kulkarni',
  email: 'rohan@finstack.in',
  role: 'USER',
  roles: ['ROLE_USER'],
  status: 'ACTIVE',
};

const SAMPLE_PLANS = [
  {
    id: 1,
    code: 'STARTER',
    name: 'Starter',
    description: 'For individuals getting organized.',
    monthlyPriceInr: 0,
    yearlyMonthlyEquivalentInr: 0,
    yearlyTotalInr: 0,
    maxProjects: '3 projects',
    storageGb: 1,
    features: ['3 projects', 'Basic task management'],
  },
  {
    id: 2,
    code: 'PROFESSIONAL',
    name: 'Professional',
    description: 'For growing product teams managing active roadmaps.',
    monthlyPriceInr: 799,
    yearlyMonthlyEquivalentInr: 599,
    yearlyTotalInr: 7188,
    maxProjects: 'Unlimited',
    storageGb: 50,
    features: ['Unlimited projects', '50 GB storage', 'Priority support'],
  },
  {
    id: 3,
    code: 'BUSINESS',
    name: 'Business',
    description: 'For multi-team organizations needing custom workflows.',
    monthlyPriceInr: 1499,
    yearlyMonthlyEquivalentInr: 1124,
    yearlyTotalInr: 13488,
    maxProjects: 'Unlimited',
    storageGb: 500,
    features: ['Unlimited team members', '500 GB storage', 'Custom workflows'],
  },
];

const ACTIVE_PRO_SUB = {
  id: 101,
  billingCycle: 'MONTHLY',
  status: 'ACTIVE',
  amountInr: 799,
  startDate: '2026-11-01T00:00:00Z',
  endDate: '2026-12-01T00:00:00Z',
  nextBillingDate: '2026-12-01T00:00:00Z',
  autoRenew: true,
  createdAt: '2026-11-01T00:00:00Z',
  plan: SAMPLE_PLANS[1],
};

const CANCELLED_STARTER_SUB = {
  id: 98,
  billingCycle: 'MONTHLY',
  status: 'CANCELLED',
  amountInr: 0,
  startDate: '2026-10-01T00:00:00Z',
  endDate: '2026-10-31T00:00:00Z',
  nextBillingDate: null,
  autoRenew: false,
  createdAt: '2026-10-01T00:00:00Z',
  plan: SAMPLE_PLANS[0],
};

describe('Planora Subscription Management Dashboard', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    tokenStorage.setToken('valid-jwt-token');
    tokenStorage.setUser(SAMPLE_USER);
  });

  it('shows loading state and renders user subscriptions, status badges, dates, amount, and history', async () => {
    let resolveSubs;
    const subsPromise = new Promise((resolve) => {
      resolveSubs = resolve;
    });

    vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({ data: { success: true, data: SAMPLE_USER } });
      }
      if (url === '/subscriptions/my') {
        return subsPromise;
      }
      if (url === '/plans') {
        return Promise.resolve({ data: { success: true, data: SAMPLE_PLANS } });
      }
      return Promise.reject(new Error('Unexpected GET ' + url));
    });

    renderSubscriptionDashboard();

    expect(await screen.findByText(/loading subscription management/i)).toBeInTheDocument();

    resolveSubs({
      data: {
        success: true,
        data: {
          activeSubscription: ACTIVE_PRO_SUB,
          subscriptions: [ACTIVE_PRO_SUB, CANCELLED_STARTER_SUB],
          history: [
            {
              id: 301,
              subscriptionId: 101,
              fromPlanCode: 'STARTER',
              toPlanCode: 'PROFESSIONAL',
              fromStatus: 'PENDING',
              toStatus: 'ACTIVE',
              billingCycle: 'MONTHLY',
              action: 'ACTIVATED',
              note: 'Professional monthly plan activated',
              effectiveDate: '2026-11-01T00:00:00Z',
            },
          ],
        },
      },
    });

    expect(await screen.findByRole('heading', { name: /your subscriptions \(2\)/i })).toBeInTheDocument();
    expect(screen.getAllByText(/for growing product teams managing active roadmaps/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('ACTIVE').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('CANCELLED').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/professional monthly plan activated/i)).toBeInTheDocument();
  });

  it('renders empty subscription state with link to pricing page', async () => {
    vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({ data: { success: true, data: SAMPLE_USER } });
      }
      if (url === '/subscriptions/my') {
        return Promise.resolve({
          data: {
            success: true,
            data: { activeSubscription: null, subscriptions: [], history: [] },
          },
        });
      }
      if (url === '/plans') {
        return Promise.resolve({ data: { success: true, data: SAMPLE_PLANS } });
      }
      return Promise.reject(new Error('Unexpected GET ' + url));
    });

    renderSubscriptionDashboard();

    expect(await screen.findByText(/you have no subscriptions yet/i)).toBeInTheDocument();
    const pricingLink = screen.getByRole('link', { name: /go to pricing page/i });
    expect(pricingLink).toHaveAttribute('href', '/pricing');
  });

  it('opens subscription details modal via GET /subscriptions/{id}', async () => {
    const user = userEvent.setup();
    const getSpy = vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({ data: { success: true, data: SAMPLE_USER } });
      }
      if (url === '/subscriptions/my') {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              activeSubscription: ACTIVE_PRO_SUB,
              subscriptions: [ACTIVE_PRO_SUB],
              history: [],
            },
          },
        });
      }
      if (url === '/plans') {
        return Promise.resolve({ data: { success: true, data: SAMPLE_PLANS } });
      }
      if (url === '/subscriptions/101') {
        return Promise.resolve({ data: { success: true, data: ACTIVE_PRO_SUB } });
      }
      return Promise.reject(new Error('Unexpected GET ' + url));
    });

    renderSubscriptionDashboard();

    const detailsButtons = await screen.findAllByRole('button', { name: /view details/i });
    await user.click(detailsButtons[0]);

    expect(getSpy).toHaveBeenCalledWith('/subscriptions/101');
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/professional plan \(#101\)/i)).toBeInTheDocument();
    expect(within(dialog).getByText('50 GB storage')).toBeInTheDocument();
  });

  it('requires confirmation before calling PUT /subscriptions/{id}/cancel', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({ data: { success: true, data: SAMPLE_USER } });
      }
      if (url === '/subscriptions/my') {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              activeSubscription: ACTIVE_PRO_SUB,
              subscriptions: [ACTIVE_PRO_SUB],
              history: [],
            },
          },
        });
      }
      if (url === '/plans') {
        return Promise.resolve({ data: { success: true, data: SAMPLE_PLANS } });
      }
      return Promise.reject(new Error('Unexpected GET ' + url));
    });

    const putSpy = vi.spyOn(apiClient, 'put').mockResolvedValueOnce({
      data: { success: true, data: { ...ACTIVE_PRO_SUB, status: 'CANCELLED', autoRenew: false } },
    });

    renderSubscriptionDashboard();

    await user.click(await screen.findByRole('button', { name: /cancel subscription/i }));

    // Confirmation dialog opens; API must NOT have been called yet
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/confirm subscription cancellation/i)).toBeInTheDocument();
    expect(putSpy).not.toHaveBeenCalled();

    // Dismissing keeps subscription intact
    await user.click(within(dialog).getByRole('button', { name: /keep subscription/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(putSpy).not.toHaveBeenCalled();

    // Re-open and confirm cancellation
    await user.click(screen.getByRole('button', { name: /cancel subscription/i }));
    const confirmDialog = await screen.findByRole('dialog');
    await user.click(within(confirmDialog).getByRole('button', { name: /confirm cancellation/i }));

    await waitFor(() => {
      expect(putSpy).toHaveBeenCalledWith('/subscriptions/101/cancel');
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(/has been cancelled/i);
  });

  it('handles API errors with retry recovery', async () => {
    const user = userEvent.setup();
    let calls = 0;

    vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({ data: { success: true, data: SAMPLE_USER } });
      }
      if (url === '/subscriptions/my') {
        calls += 1;
        if (calls === 1) {
          return Promise.reject(new Error('Failed to reach subscription endpoint.'));
        }
        return Promise.resolve({
          data: {
            success: true,
            data: { activeSubscription: null, subscriptions: [], history: [] },
          },
        });
      }
      if (url === '/plans') {
        return Promise.resolve({ data: { success: true, data: SAMPLE_PLANS } });
      }
      return Promise.reject(new Error('Unexpected GET ' + url));
    });

    renderSubscriptionDashboard();

    expect(await screen.findByRole('alert')).toHaveTextContent(/failed to reach subscription endpoint/i);
    await user.click(screen.getByRole('button', { name: /retry/i }));

    await waitFor(() => {
      expect(calls).toBe(2);
    });
    expect(await screen.findByText(/you have no subscriptions yet/i)).toBeInTheDocument();
  });
});
