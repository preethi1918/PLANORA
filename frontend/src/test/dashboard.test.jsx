import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App.jsx';
import { AuthProvider } from '../context/AuthContext.jsx';
import apiClient, { tokenStorage } from '../services/api.js';

function renderDashboard(initialEntries = ['/dashboard']) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>
  );
}

const SAMPLE_USER = {
  id: 21,
  fullName: 'Meera Nair',
  email: 'meera@northstar.in',
  company: 'Northstar Retail',
  jobTitle: 'Operations Director',
  role: 'USER',
  roles: ['ROLE_USER'],
  status: 'ACTIVE',
  createdAt: '2026-01-10T08:00:00Z',
};

describe('Planora User Dashboard', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    tokenStorage.setToken('valid-jwt-token');
    tokenStorage.setUser(SAMPLE_USER);
  });

  it('shows loading state and renders active subscription, account info, renewal date, activity, and quick actions', async () => {
    let resolveSubscriptions;
    const subPromise = new Promise((resolve) => {
      resolveSubscriptions = resolve;
    });

    vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({ data: { success: true, data: SAMPLE_USER } });
      }
      if (url === '/subscriptions/my') {
        return subPromise;
      }
      return Promise.reject(new Error('Unexpected GET ' + url));
    });

    renderDashboard(['/dashboard']);

    expect(await screen.findByText(/loading your subscription overview/i)).toBeInTheDocument();

    resolveSubscriptions({
      data: {
        success: true,
        data: {
          activeSubscription: {
            id: 101,
            billingCycle: 'YEARLY',
            status: 'ACTIVE',
            amountInr: 7188,
            startDate: '2026-11-01T00:00:00Z',
            endDate: '2027-11-01T00:00:00Z',
            nextBillingDate: '2027-11-01T00:00:00Z',
            autoRenew: true,
            plan: {
              id: 2,
              code: 'PROFESSIONAL',
              name: 'Professional',
              monthlyPriceInr: 799,
              yearlyMonthlyEquivalentInr: 599,
              yearlyTotalInr: 7188,
              maxProjects: 'Unlimited',
              maxMembers: '10 team members',
              storageGb: 50,
              supportTier: 'Priority support',
            },
          },
          subscriptions: [],
          history: [
            {
              id: 501,
              subscriptionId: 101,
              fromPlanCode: 'STARTER',
              toPlanCode: 'PROFESSIONAL',
              fromStatus: 'PENDING',
              toStatus: 'ACTIVE',
              billingCycle: 'YEARLY',
              action: 'ACTIVATED',
              note: 'Annual Professional plan activated after verified payment',
              effectiveDate: '2026-11-01T00:00:00Z',
            },
          ],
        },
      },
    });

    const proLabels = await screen.findAllByText('Professional');
    expect(proLabels.length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole('heading', { name: /welcome, meera nair/i })).toBeInTheDocument();
    expect(screen.getByText('₹599 / mo')).toBeInTheDocument();
    expect(screen.getByText(/billed annually at ₹7,188\/yr/i)).toBeInTheDocument();
    expect(screen.getByText(/northstar retail/i)).toBeInTheDocument();
    expect(screen.getByText(/annual professional plan activated/i)).toBeInTheDocument();

    expect(screen.getAllByRole('link', { name: /view plans/i }).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByRole('link', { name: /manage subscription/i }).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByRole('link', { name: /billing history/i }).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByRole('link', { name: /update profile/i }).length).toBeGreaterThanOrEqual(1);
  });

  it('renders empty state cleanly when user has no active subscription or history', async () => {
    vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({ data: { success: true, data: SAMPLE_USER } });
      }
      if (url === '/subscriptions/my') {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              activeSubscription: null,
              subscriptions: [],
              history: [],
            },
          },
        });
      }
      return Promise.reject(new Error('Unexpected GET ' + url));
    });

    renderDashboard(['/dashboard']);

    expect(await screen.findByText(/no subscription found yet/i)).toBeInTheDocument();
    expect(screen.getByText(/no active subscription/i)).toBeInTheDocument();
    expect(screen.getByText(/no subscription activity recorded yet/i)).toBeInTheDocument();
  });

  it('handles API errors gracefully and allows retrying', async () => {
    const user = userEvent.setup();
    let subscriptionCalls = 0;

    vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({ data: { success: true, data: SAMPLE_USER } });
      }
      if (url === '/subscriptions/my') {
        subscriptionCalls += 1;
        if (subscriptionCalls === 1) {
          return Promise.reject(new Error('Subscription service temporarily unavailable.'));
        }
        return Promise.resolve({
          data: {
            success: true,
            data: { activeSubscription: null, subscriptions: [], history: [] },
          },
        });
      }
      return Promise.reject(new Error('Unexpected GET ' + url));
    });

    renderDashboard(['/dashboard']);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /subscription service temporarily unavailable/i
    );

    await user.click(screen.getByRole('button', { name: /retry/i }));

    await waitFor(() => {
      expect(subscriptionCalls).toBe(2);
    });
    expect(await screen.findByText(/no subscription found yet/i)).toBeInTheDocument();
  });

  it('updates user profile from Profile & Security page via PUT /users/me', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({
          data: {
            success: true,
            data: { ...SAMPLE_USER, fullName: 'Meera K. Nair' },
          },
        });
      }
      return Promise.resolve({ data: { success: true, data: null } });
    });

    const putSpy = vi.spyOn(apiClient, 'put').mockResolvedValueOnce({
      data: {
        success: true,
        data: { ...SAMPLE_USER, fullName: 'Meera K. Nair' },
      },
    });

    renderDashboard(['/dashboard/profile']);

    const nameInput = await screen.findByLabelText(/full name/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'Meera K. Nair');
    await user.click(screen.getByRole('button', { name: /save profile/i }));

    expect(putSpy).toHaveBeenCalledWith('/users/me', {
      fullName: 'Meera K. Nair',
      company: 'Northstar Retail',
      jobTitle: 'Operations Director',
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(/profile updated successfully/i);
  });
});
