import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App.jsx';
import { AuthProvider } from '../context/AuthContext.jsx';
import apiClient, { tokenStorage } from '../services/api.js';

function renderAdmin(path = '/admin') {
  return render(
    <MemoryRouter initialEntries={[path]}>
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

describe('Planora Admin Dashboard', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    tokenStorage.setToken('admin-jwt-token');
    tokenStorage.setUser(ADMIN_USER);
  });

  it('renders loading state and live platform KPIs, subscription breakdown, and recent transactions', async () => {
    vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({ data: { success: true, data: ADMIN_USER } });
      }
      if (url === '/admin/dashboard') {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              totalUsers: 24,
              activeUsers: 22,
              suspendedUsers: 2,
              totalSubscriptions: 19,
              activeSubscriptions: 14,
              pendingSubscriptions: 2,
              cancelledSubscriptions: 2,
              expiredSubscriptions: 1,
              totalPayments: 18,
              successfulPayments: 15,
              failedPayments: 3,
              totalRevenueInr: 42500,
              monthlyRecurringRevenueInr: 14780,
              recentTransactions: [
                {
                  id: 301,
                  transactionId: 'pay_test_9911',
                  customerName: 'Aarav Mehta',
                  customerEmail: 'aarav@acme.in',
                  planName: 'Business',
                  billingCycle: 'MONTHLY',
                  amountInr: 2499,
                  status: 'SUCCESS',
                  paymentMethod: 'RAZORPAY_TEST',
                  paidAt: '2026-12-01T10:00:00Z',
                  createdAt: '2026-12-01T10:00:00Z',
                },
              ],
            },
          },
        });
      }
      return Promise.reject(new Error('Unexpected GET ' + url));
    });

    renderAdmin('/admin');

    expect(await screen.findByRole('heading', { name: /planora control center/i })).toBeInTheDocument();
    expect(screen.getByText('24')).toBeInTheDocument();
    expect(screen.getByText('₹42,500')).toBeInTheDocument();
    expect(screen.getByText(/mrr run-rate ₹14,780\/mo/i)).toBeInTheDocument();
    expect(screen.getByText('pay_test_9911')).toBeInTheDocument();
    expect(screen.getByText('Aarav Mehta')).toBeInTheDocument();
  });

  it('shows empty transaction state and recovers cleanly from API error on retry', async () => {
    const user = userEvent.setup();
    let attempt = 0;

    vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({ data: { success: true, data: ADMIN_USER } });
      }
      if (url === '/admin/dashboard') {
        attempt += 1;
        if (attempt === 1) {
          return Promise.reject(new Error('Admin metrics service temporarily unavailable'));
        }
        return Promise.resolve({
          data: {
            success: true,
            data: {
              totalUsers: 5,
              activeUsers: 5,
              suspendedUsers: 0,
              totalSubscriptions: 0,
              activeSubscriptions: 0,
              pendingSubscriptions: 0,
              cancelledSubscriptions: 0,
              expiredSubscriptions: 0,
              totalPayments: 0,
              successfulPayments: 0,
              failedPayments: 0,
              totalRevenueInr: 0,
              monthlyRecurringRevenueInr: 0,
              recentTransactions: [],
            },
          },
        });
      }
      return Promise.reject(new Error('Unexpected GET ' + url));
    });

    renderAdmin('/admin');

    expect(
      await screen.findByText(/admin metrics service temporarily unavailable/i)
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /retry/i }));

    expect(
      await screen.findByText(/no payment transactions have been recorded on the platform yet/i)
    ).toBeInTheDocument();
  });
});
