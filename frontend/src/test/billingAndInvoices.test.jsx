import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App.jsx';
import { AuthProvider } from '../context/AuthContext.jsx';
import apiClient, { tokenStorage } from '../services/api.js';

function renderBilling(initialEntries = ['/dashboard/billing']) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>
  );
}

const SAMPLE_USER = {
  id: 31,
  fullName: 'Ananya Deshmukh',
  email: 'ananya@kestrel.in',
  role: 'USER',
  roles: ['ROLE_USER'],
  status: 'ACTIVE',
};

const SAMPLE_PAYMENTS = [
  {
    id: 201,
    transactionId: 'pay_991122',
    gatewayOrderId: 'order_991122',
    gatewayPaymentId: 'pay_991122',
    subscriptionId: 55,
    planId: 2,
    planCode: 'PROFESSIONAL',
    planName: 'Professional',
    billingCycle: 'YEARLY',
    amountInr: 7188,
    currency: 'INR',
    status: 'SUCCESS',
    paymentMethod: 'UPI',
    providerMode: 'SANDBOX_SIMULATOR',
    paidAt: '2026-11-15T10:00:00Z',
    createdAt: '2026-11-15T09:59:00Z',
  },
  {
    id: 202,
    transactionId: 'order_882211',
    gatewayOrderId: 'order_882211',
    gatewayPaymentId: null,
    subscriptionId: 54,
    planId: 3,
    planCode: 'BUSINESS',
    planName: 'Business',
    billingCycle: 'MONTHLY',
    amountInr: 1499,
    currency: 'INR',
    status: 'FAILED',
    paymentMethod: 'CARD',
    providerMode: 'SANDBOX_SIMULATOR',
    failureReason: 'Issuer declined transaction',
    paidAt: null,
    createdAt: '2026-11-10T08:00:00Z',
  },
];

const SAMPLE_INVOICES = [
  {
    id: 401,
    invoiceNumber: 'INV-2026-00201',
    subscriptionId: 55,
    paymentId: 201,
    transactionId: 'pay_991122',
    planName: 'Professional',
    billingCycle: 'YEARLY',
    amountInr: 7188,
    taxInr: 0,
    totalInr: 7188,
    status: 'PAID',
    issuedAt: '2026-11-15T10:00:00Z',
  },
];

describe('Planora Billing History & Invoice Management', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    tokenStorage.setToken('valid-jwt-token');
    tokenStorage.setUser(SAMPLE_USER);
    window.URL.createObjectURL = vi.fn(() => 'blob:invoice-url');
    window.URL.revokeObjectURL = vi.fn();
  });

  it('shows loading state and renders payment transactions, invoices, and transaction details modal', async () => {
    const user = userEvent.setup();
    let resolvePayments;
    const paymentsPromise = new Promise((resolve) => {
      resolvePayments = resolve;
    });

    const getSpy = vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({ data: { success: true, data: SAMPLE_USER } });
      }
      if (url === '/payments/my') {
        return paymentsPromise;
      }
      if (url === '/invoices/my') {
        return Promise.resolve({ data: { success: true, data: SAMPLE_INVOICES } });
      }
      if (url === '/payments/201') {
        return Promise.resolve({ data: { success: true, data: SAMPLE_PAYMENTS[0] } });
      }
      return Promise.reject(new Error('Unexpected GET ' + url));
    });

    renderBilling(['/dashboard/billing']);

    expect(await screen.findByText(/loading billing history/i)).toBeInTheDocument();

    resolvePayments({ data: { success: true, data: SAMPLE_PAYMENTS } });

    expect(await screen.findByText('pay_991122')).toBeInTheDocument();
    expect(screen.getByText('order_882211')).toBeInTheDocument();
    expect(screen.getByText('UPI')).toBeInTheDocument();
    expect(screen.getAllByText('SUCCESS').length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText('FAILED').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('INV-2026-00201')).toBeInTheDocument();
    expect(screen.getByText('PAID')).toBeInTheDocument();

    // Open transaction details modal
    const detailButtons = screen.getAllByRole('button', { name: /details/i });
    await user.click(detailButtons[0]);

    expect(getSpy).toHaveBeenCalledWith('/payments/201');
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('order_991122')).toBeInTheDocument();
  });

  it('renders empty states when user has no payments or invoices', async () => {
    vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({ data: { success: true, data: SAMPLE_USER } });
      }
      if (url === '/payments/my' || url === '/invoices/my') {
        return Promise.resolve({ data: { success: true, data: [] } });
      }
      return Promise.reject(new Error('Unexpected GET ' + url));
    });

    renderBilling(['/dashboard/billing']);

    expect(await screen.findByText(/no payment transactions found/i)).toBeInTheDocument();
    expect(screen.getByText(/no invoices available yet/i)).toBeInTheDocument();
  });

  it('filters payments by status and date via /payments/my query params', async () => {
    const user = userEvent.setup();
    const getSpy = vi.spyOn(apiClient, 'get').mockImplementation((url, config) => {
      if (url === '/auth/me') {
        return Promise.resolve({ data: { success: true, data: SAMPLE_USER } });
      }
      if (url === '/payments/my') {
        const status = config?.params?.status;
        const filtered = status
          ? SAMPLE_PAYMENTS.filter((p) => p.status === status)
          : SAMPLE_PAYMENTS;
        return Promise.resolve({ data: { success: true, data: filtered } });
      }
      if (url === '/invoices/my') {
        return Promise.resolve({ data: { success: true, data: SAMPLE_INVOICES } });
      }
      return Promise.reject(new Error('Unexpected GET ' + url));
    });

    renderBilling(['/dashboard/billing']);

    expect(await screen.findByText('pay_991122')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'FAILED' }));

    await waitFor(() => {
      expect(getSpy).toHaveBeenCalledWith('/payments/my', {
        params: { status: 'FAILED' },
      });
    });
    expect(screen.queryByText('pay_991122')).not.toBeInTheDocument();
    expect(screen.getByText('order_882211')).toBeInTheDocument();
  });

  it('downloads PDF invoice via GET /invoices/{id}/download', async () => {
    const user = userEvent.setup();
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    const getSpy = vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({ data: { success: true, data: SAMPLE_USER } });
      }
      if (url === '/payments/my') {
        return Promise.resolve({ data: { success: true, data: SAMPLE_PAYMENTS } });
      }
      if (url === '/invoices/my') {
        return Promise.resolve({ data: { success: true, data: SAMPLE_INVOICES } });
      }
      if (url === '/invoices/401/download') {
        return Promise.resolve({ data: new Uint8Array([37, 80, 68, 70, 45]) });
      }
      return Promise.reject(new Error('Unexpected GET ' + url));
    });

    renderBilling(['/dashboard/invoices']);

    const downloadBtn = await screen.findByRole('button', { name: /download pdf/i });
    await user.click(downloadBtn);

    await waitFor(() => {
      expect(getSpy).toHaveBeenCalledWith('/invoices/401/download', {
        responseType: 'blob',
      });
    });
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(window.URL.createObjectURL).toHaveBeenCalledTimes(1);
  });

  it('displays API error state and supports retry', async () => {
    const user = userEvent.setup();
    let calls = 0;

    vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({ data: { success: true, data: SAMPLE_USER } });
      }
      if (url === '/payments/my') {
        calls += 1;
        if (calls === 1) {
          return Promise.reject(new Error('Billing records unavailable.'));
        }
        return Promise.resolve({ data: { success: true, data: [] } });
      }
      if (url === '/invoices/my') {
        return Promise.resolve({ data: { success: true, data: [] } });
      }
      return Promise.reject(new Error('Unexpected GET ' + url));
    });

    renderBilling(['/dashboard/billing']);

    expect(await screen.findByRole('alert')).toHaveTextContent(/billing records unavailable/i);
    await user.click(screen.getByRole('button', { name: /retry/i }));

    await waitFor(() => {
      expect(calls).toBe(2);
    });
    expect(await screen.findByText(/no payment transactions found/i)).toBeInTheDocument();
  });
});
