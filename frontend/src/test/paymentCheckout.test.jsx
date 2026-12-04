import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App.jsx';
import { AuthProvider } from '../context/AuthContext.jsx';
import apiClient, { tokenStorage } from '../services/api.js';

function renderRoute(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>
  );
}

const SAMPLE_USER = {
  id: 41,
  fullName: 'Vikram Rao',
  email: 'vikram@planora.in',
  role: 'USER',
  roles: ['ROLE_USER'],
  status: 'ACTIVE',
};

const SAMPLE_PLANS = [
  {
    id: 1,
    code: 'STARTER',
    name: 'Starter',
    description: 'Starter plan',
    monthlyPriceInr: 0,
    yearlyMonthlyEquivalentInr: 0,
    yearlyTotalInr: 0,
    maxProjects: '3 projects',
    storageGb: 1,
    features: ['3 projects'],
  },
  {
    id: 2,
    code: 'PROFESSIONAL',
    name: 'Professional',
    description: 'Pro plan',
    monthlyPriceInr: 799,
    yearlyMonthlyEquivalentInr: 599,
    yearlyTotalInr: 7188,
    maxProjects: 'Unlimited',
    storageGb: 50,
    features: ['Unlimited projects'],
  },
];

describe('Planora Razorpay Test Mode & Sandbox Checkout Integration', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    tokenStorage.setToken('valid-jwt-token');
    tokenStorage.setUser(SAMPLE_USER);
    delete window.Razorpay;
  });

  it('creates payment order and completes Sandbox Simulator verification from My Subscription', async () => {
    const user = userEvent.setup();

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

    const postSpy = vi.spyOn(apiClient, 'post').mockImplementation((url) => {
      if (url === '/payments/create-order') {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              paymentId: 501,
              subscriptionId: 801,
              gatewayOrderId: 'order_sim_abc123',
              amountInr: 799,
              amountPaise: 79900,
              currency: 'INR',
              keyId: null,
              providerMode: 'SANDBOX_SIMULATOR',
              sandboxMode: true,
              planCode: 'PROFESSIONAL',
              planName: 'Professional',
              billingCycle: 'MONTHLY',
              sandboxPaymentId: 'pay_sim_xyz789',
              sandboxSignature: 'sig_sim_valid',
            },
          },
        });
      }
      if (url === '/payments/verify') {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              payment: { id: 501, status: 'SUCCESS' },
              subscription: {
                id: 801,
                status: 'ACTIVE',
                billingCycle: 'MONTHLY',
                plan: SAMPLE_PLANS[1],
              },
              invoice: {
                id: 901,
                invoiceNumber: 'INV-2026-00501',
                totalInr: 799,
                status: 'PAID',
              },
            },
          },
        });
      }
      return Promise.reject(new Error('Unexpected POST ' + url));
    });

    renderRoute('/dashboard/subscription');

    const subscribeButtons = await screen.findAllByRole('button', { name: /subscribe & pay/i });
    await user.click(subscribeButtons[0]);

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/complete professional subscription/i)).toBeInTheDocument();
    expect(within(dialog).getByText('₹799')).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: /pay ₹799/i }));

    expect(postSpy).toHaveBeenCalledWith('/payments/create-order', {
      planId: 2,
      billingCycle: 'MONTHLY',
    });

    const completeSimBtn = await within(dialog).findByRole('button', {
      name: /complete simulated test payment/i,
    });
    await user.click(completeSimBtn);

    expect(postSpy).toHaveBeenCalledWith('/payments/verify', {
      gatewayOrderId: 'order_sim_abc123',
      gatewayPaymentId: 'pay_sim_xyz789',
      gatewaySignature: 'sig_sim_valid',
      paymentMethod: 'SANDBOX_SIMULATOR',
    });

    expect(
      await within(dialog).findByText(/payment verified & subscription activated/i)
    ).toBeInTheDocument();
    expect(within(dialog).getByText('INV-2026-00501')).toBeInTheDocument();
  });

  it('opens official Razorpay Test Checkout when backend returns rzp_test key_id and verifies signature', async () => {
    const user = userEvent.setup();
    let capturedRzpOptions = null;

    window.Razorpay = vi.fn().mockImplementation((options) => {
      capturedRzpOptions = options;
      return {
        open: vi.fn(),
        on: vi.fn(),
      };
    });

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

    const postSpy = vi.spyOn(apiClient, 'post').mockImplementation((url) => {
      if (url === '/payments/create-order') {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              paymentId: 601,
              subscriptionId: 802,
              gatewayOrderId: 'order_rzp_test_1',
              amountInr: 799,
              amountPaise: 79900,
              currency: 'INR',
              keyId: 'rzp_test_demo123',
              providerMode: 'RAZORPAY_TEST',
              sandboxMode: false,
              planCode: 'PROFESSIONAL',
              planName: 'Professional',
              billingCycle: 'MONTHLY',
              customerName: 'Vikram Rao',
              customerEmail: 'vikram@planora.in',
            },
          },
        });
      }
      if (url === '/payments/verify') {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              payment: { id: 601, status: 'SUCCESS' },
              subscription: {
                id: 802,
                status: 'ACTIVE',
                billingCycle: 'MONTHLY',
                plan: SAMPLE_PLANS[1],
              },
              invoice: { id: 902, invoiceNumber: 'INV-2026-00601', totalInr: 799 },
            },
          },
        });
      }
      return Promise.reject(new Error('Unexpected POST ' + url));
    });

    renderRoute('/pricing');

    const proBtn = await screen.findByRole('button', { name: /choose professional/i });
    await user.click(proBtn);

    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: /pay ₹799/i }));

    await waitFor(() => {
      expect(window.Razorpay).toHaveBeenCalledTimes(1);
    });
    expect(capturedRzpOptions.key).toBe('rzp_test_demo123');
    expect(capturedRzpOptions.order_id).toBe('order_rzp_test_1');
    expect(capturedRzpOptions.amount).toBe(79900);

    // Simulate Razorpay checkout callback returning signed payment payload
    await act(async () => {
      await capturedRzpOptions.handler({
        razorpay_order_id: 'order_rzp_test_1',
        razorpay_payment_id: 'pay_rzp_test_99',
        razorpay_signature: 'rzp_hmac_sig_valid',
      });
    });

    expect(postSpy).toHaveBeenCalledWith('/payments/verify', {
      gatewayOrderId: 'order_rzp_test_1',
      gatewayPaymentId: 'pay_rzp_test_99',
      gatewaySignature: 'rzp_hmac_sig_valid',
      paymentMethod: 'RAZORPAY_TEST',
    });
    expect(
      await within(dialog).findByText(/payment verified & subscription activated/i)
    ).toBeInTheDocument();
  });

  it('records payment failure when simulated checkout fails', async () => {
    const user = userEvent.setup();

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

    const postSpy = vi.spyOn(apiClient, 'post').mockImplementation((url) => {
      if (url === '/payments/create-order') {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              paymentId: 701,
              subscriptionId: 803,
              gatewayOrderId: 'order_sim_fail_1',
              amountInr: 799,
              amountPaise: 79900,
              currency: 'INR',
              sandboxMode: true,
              planCode: 'PROFESSIONAL',
              planName: 'Professional',
              billingCycle: 'MONTHLY',
              sandboxPaymentId: 'pay_sim_fail',
              sandboxSignature: 'sig_sim_fail',
            },
          },
        });
      }
      if (url === '/payments/fail') {
        return Promise.resolve({
          data: { success: true, data: { id: 701, status: 'FAILED' } },
        });
      }
      return Promise.reject(new Error('Unexpected POST ' + url));
    });

    renderRoute('/dashboard/subscription');

    const subscribeButtons = await screen.findAllByRole('button', { name: /subscribe & pay/i });
    await user.click(subscribeButtons[0]);

    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: /pay ₹799/i }));

    const failBtn = await within(dialog).findByRole('button', { name: /simulate failure/i });
    await user.click(failBtn);

    expect(postSpy).toHaveBeenCalledWith('/payments/fail', {
      gatewayOrderId: 'order_sim_fail_1',
      reason: 'Simulated test payment failure',
      cancelled: false,
    });
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(/simulated payment failed/i);
  });
});
