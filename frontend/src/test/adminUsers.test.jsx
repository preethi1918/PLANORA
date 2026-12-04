import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App.jsx';
import { AuthProvider } from '../context/AuthContext.jsx';
import apiClient, { tokenStorage } from '../services/api.js';

function renderAdminUsers() {
  return render(
    <MemoryRouter initialEntries={['/admin/users']}>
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

const CUSTOMER_ROW = {
  id: 15,
  fullName: 'Riya Sharma',
  email: 'riya@acme.in',
  company: 'Acme Tech',
  jobTitle: 'VP Product',
  status: 'ACTIVE',
  role: 'USER',
  roles: ['ROLE_USER'],
  activePlanName: 'Professional',
  subscriptionCount: 1,
  totalSpentInr: 799,
  createdAt: '2026-11-15T09:00:00Z',
};

describe('Planora Admin User Management', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    tokenStorage.setToken('admin-jwt-token');
    tokenStorage.setUser(ADMIN_USER);
  });

  it('lists users, supports search/filter, inspects details, and updates user status after confirmation', async () => {
    const user = userEvent.setup();
    let currentRowStatus = 'ACTIVE';

    const getSpy = vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({ data: { success: true, data: ADMIN_USER } });
      }
      if (url === '/admin/users') {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              content: [{ ...CUSTOMER_ROW, status: currentRowStatus }],
              page: 0,
              size: 15,
              totalElements: 1,
              totalPages: 1,
              last: true,
            },
          },
        });
      }
      if (url === '/admin/users/15') {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              user: CUSTOMER_ROW,
              subscriptions: [
                {
                  id: 50,
                  billingCycle: 'MONTHLY',
                  amountInr: 799,
                  status: 'ACTIVE',
                  startDate: '2026-11-15T09:00:00Z',
                  plan: { id: 2, name: 'Professional', code: 'PROFESSIONAL' },
                },
              ],
              payments: [],
            },
          },
        });
      }
      return Promise.reject(new Error('Unexpected GET ' + url));
    });

    const putSpy = vi.spyOn(apiClient, 'put').mockImplementation((url, body) => {
      if (url === '/admin/users/15/status') {
        currentRowStatus = body.status;
        return Promise.resolve({
          data: {
            success: true,
            data: { ...CUSTOMER_ROW, status: body.status },
          },
        });
      }
      return Promise.reject(new Error('Unexpected PUT ' + url));
    });

    renderAdminUsers();

    expect(await screen.findByText('Riya Sharma')).toBeInTheDocument();

    // Filter by search query
    await user.type(screen.getByLabelText(/search users by name or email/i), 'riya@acme.in');
    await user.click(screen.getByRole('button', { name: /^search$/i }));
    expect(getSpy).toHaveBeenCalledWith('/admin/users', {
      params: { page: 0, size: 15, search: 'riya@acme.in' },
    });

    // Open user details modal
    await user.click(screen.getByRole('button', { name: /details/i }));
    const detailsDialog = await screen.findByRole('dialog');
    expect(await within(detailsDialog).findByText(/acme tech · vp product/i)).toBeInTheDocument();
    await user.click(within(detailsDialog).getByRole('button', { name: /close user details/i }));

    // Suspend user with confirmation
    await user.click(screen.getByRole('button', { name: /^suspend$/i }));
    const confirmDialog = await screen.findByRole('dialog');
    await user.click(within(confirmDialog).getByRole('button', { name: /confirm suspend/i }));

    expect(putSpy).toHaveBeenCalledWith('/admin/users/15/status', { status: 'SUSPENDED' });
    expect(await screen.findByText(/riya sharma is now suspended/i)).toBeInTheDocument();
  });
});
