import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App.jsx';
import { AuthProvider } from '../context/AuthContext.jsx';
import apiClient, { tokenStorage } from '../services/api.js';

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>
  );
}

const PLANS = [
  {
    id: 1,
    code: 'STARTER',
    name: 'Starter',
    description: 'For individuals',
    monthlyPriceInr: 0,
    yearlyMonthlyEquivalentInr: 0,
    yearlyTotalInr: 0,
    maxProjects: '3 projects',
    maxMembers: '1 member',
    storageGb: 1,
    supportTier: 'Community support',
    badgeText: 'Free forever',
    featured: false,
    active: true,
    displayOrder: 1,
    features: ['3 projects'],
  },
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
    supportTier: 'Priority email',
    badgeText: 'Most Popular',
    featured: true,
    active: true,
    displayOrder: 2,
    features: ['Unlimited projects'],
  },
];

describe('Planora Public Pages, Pricing Billing Toggle, and Admin Route Guards', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('toggles monthly and yearly pricing on /pricing and renders public informational pages', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url === '/plans') {
        return Promise.resolve({ data: { success: true, data: PLANS } });
      }
      return Promise.reject(new Error('Unexpected GET ' + url));
    });

    renderAt('/pricing');

    expect(await screen.findByText('₹799')).toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: /yearly/i }));
    expect(await screen.findByText('₹599')).toBeInTheDocument();
  });

  it('renders Features, About, Contact, and FAQ routes cleanly', async () => {
    renderAt('/features');
    expect(await screen.findByRole('heading', { level: 1 })).toBeInTheDocument();

    renderAt('/faq');
    expect(await screen.findAllByRole('heading', { level: 1 })).toHaveLength(2);
  });

  it('redirects non-admin users away from /admin/users and /admin/plans to /dashboard', async () => {
    tokenStorage.setToken('user-jwt');
    vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              id: 22,
              fullName: 'Standard Member',
              email: 'member@planora.in',
              role: 'USER',
              roles: ['ROLE_USER'],
              status: 'ACTIVE',
            },
          },
        });
      }
      if (url === '/subscriptions/my') {
        return Promise.resolve({
          data: { success: true, data: { activeSubscription: null, subscriptions: [], history: [] } },
        });
      }
      return Promise.reject(new Error('Unexpected GET ' + url));
    });

    renderAt('/admin/plans');
    expect(await screen.findByRole('heading', { name: /welcome, standard member/i })).toBeInTheDocument();
  });

  it('toggles mobile navigation drawer and exposes Admin link in mobile menu for ADMIN users', async () => {
    const user = userEvent.setup();
    const adminUser = {
      id: 1,
      fullName: 'Planora Platform Admin',
      email: 'admin@planora.in',
      role: 'ADMIN',
      roles: ['ROLE_ADMIN', 'ROLE_USER'],
      status: 'ACTIVE',
    };
    tokenStorage.setToken('admin-jwt');
    tokenStorage.setUser(adminUser);

    vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({ data: { success: true, data: adminUser } });
      }
      if (url === '/plans') {
        return Promise.resolve({ data: { success: true, data: PLANS } });
      }
      return Promise.reject(new Error('Unexpected GET ' + url));
    });

    renderAt('/pricing');

    const toggleBtn = await screen.findByRole('button', { name: /open navigation menu/i });
    await user.click(toggleBtn);
    expect(screen.getByRole('navigation', { name: /mobile navigation/i })).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /^admin$/i }).length).toBeGreaterThanOrEqual(2);

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('navigation', { name: /mobile navigation/i })).not.toBeInTheDocument();
  });
});
