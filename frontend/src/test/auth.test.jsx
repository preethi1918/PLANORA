import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App.jsx';
import { AuthProvider } from '../context/AuthContext.jsx';
import apiClient, { resolveApiBaseUrl, tokenStorage } from '../services/api.js';

function renderApp(initialEntries = ['/']) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('Planora Frontend Authentication Integration', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('shows Login and Register links in Navbar when logged out and redirects /dashboard to /login', async () => {
    renderApp(['/dashboard']);

    expect(await screen.findByRole('heading', { name: /sign in to planora/i })).toBeInTheDocument();
    const header = screen.getByRole('banner');
    expect(within(header).getByRole('link', { name: /^login$/i })).toBeInTheDocument();
    expect(within(header).getByRole('link', { name: /^register$/i })).toBeInTheDocument();
    expect(within(header).queryByRole('button', { name: /logout/i })).not.toBeInTheDocument();
  });

  it('validates login form and displays backend error on invalid credentials', async () => {
    const user = userEvent.setup();
    const postSpy = vi
      .spyOn(apiClient, 'post')
      .mockRejectedValueOnce(new Error('Invalid email or password.'));

    renderApp(['/login']);

    await user.click(screen.getByRole('button', { name: /sign in/i }));
    expect(screen.getByText(/please enter a valid email address/i)).toBeInTheDocument();
    expect(screen.getByText(/password is required/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/email address/i), 'aarav@company.in');
    await user.type(screen.getByLabelText(/^password$/i), 'WrongPass@123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(postSpy).toHaveBeenCalledWith('/auth/login', {
      email: 'aarav@company.in',
      password: 'WrongPass@123',
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(/invalid email or password/i);
    expect(tokenStorage.getToken()).toBeNull();
  });

  it('logs in user, stores JWT token, renders dashboard, updates Navbar, and logs out cleanly', async () => {
    const user = userEvent.setup();
    const mockUser = {
      id: 10,
      fullName: 'Aarav Mehta',
      email: 'aarav@company.in',
      role: 'USER',
      roles: ['ROLE_USER'],
      status: 'ACTIVE',
    };

    vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url === '/subscriptions/my') {
        return Promise.resolve({
          data: {
            success: true,
            data: { activeSubscription: null, subscriptions: [], history: [] },
          },
        });
      }
      return Promise.reject(new Error('Unexpected GET ' + url));
    });

    const postSpy = vi.spyOn(apiClient, 'post').mockImplementation((url) => {
      if (url === '/auth/login') {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              token: 'jwt-test-token-123',
              expiresInMs: 86400000,
              user: mockUser,
            },
          },
        });
      }
      if (url === '/auth/logout') {
        return Promise.resolve({ data: { success: true } });
      }
      return Promise.reject(new Error('Unexpected POST ' + url));
    });

    renderApp(['/login']);

    await user.type(screen.getByLabelText(/email address/i), 'aarav@company.in');
    await user.type(screen.getByLabelText(/^password$/i), 'Password@123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByRole('heading', { name: /welcome, aarav mehta/i })).toBeInTheDocument();
    expect(tokenStorage.getToken()).toBe('jwt-test-token-123');

    // Navigate back to public home via brand link to verify public Navbar shows Dashboard and Logout
    await user.click(screen.getByRole('link', { name: /planora home/i }));
    const publicHeader = screen.getByRole('banner');
    expect(within(publicHeader).getByRole('link', { name: /dashboard/i })).toBeInTheDocument();

    await user.click(within(publicHeader).getByRole('button', { name: /logout/i }));

    await waitFor(() => {
      expect(tokenStorage.getToken()).toBeNull();
    });
    expect(postSpy).toHaveBeenCalledWith('/auth/logout');
    expect(within(publicHeader).getByRole('link', { name: /^login$/i })).toBeInTheDocument();
    expect(within(publicHeader).getByRole('link', { name: /^register$/i })).toBeInTheDocument();
  });

  it('validates registration form and registers new user via backend API', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: { success: true, data: { activeSubscription: null, subscriptions: [], history: [] } },
    });

    const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          token: 'jwt-register-token-456',
          expiresInMs: 86400000,
          user: {
            id: 11,
            fullName: 'Priya Nair',
            email: 'priya@company.in',
            role: 'USER',
            roles: ['ROLE_USER'],
            status: 'ACTIVE',
          },
        },
      },
    });

    renderApp(['/register']);

    await user.type(screen.getByLabelText(/full name/i), 'Priya Nair');
    await user.type(screen.getByLabelText(/work email/i), 'priya@company.in');
    await user.type(screen.getByLabelText(/^password$/i), 'short');
    await user.type(screen.getByLabelText(/confirm password/i), 'mismatch');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(screen.getByText(/password must be at least 8 characters/i)).toBeInTheDocument();
    expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument();
    expect(postSpy).not.toHaveBeenCalled();

    await user.clear(screen.getByLabelText(/^password$/i));
    await user.type(screen.getByLabelText(/^password$/i), 'SecurePass@2026');
    await user.clear(screen.getByLabelText(/confirm password/i));
    await user.type(screen.getByLabelText(/confirm password/i), 'SecurePass@2026');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(postSpy).toHaveBeenCalledWith('/auth/register', {
      fullName: 'Priya Nair',
      email: 'priya@company.in',
      password: 'SecurePass@2026',
      confirmPassword: 'SecurePass@2026',
    });
    expect(await screen.findByRole('heading', { name: /welcome, priya nair/i })).toBeInTheDocument();
    expect(tokenStorage.getToken()).toBe('jwt-register-token-456');
  });

  it('hydrates authenticated session from /auth/me and restricts /admin to ADMIN role', async () => {
    tokenStorage.setToken('existing-jwt-token');
    vi.spyOn(apiClient, 'get').mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              id: 12,
              fullName: 'Regular User',
              email: 'user@planora.in',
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

    renderApp(['/admin']);

    expect(await screen.findByRole('heading', { name: /welcome, regular user/i })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /^admin$/i })).not.toBeInTheDocument();
  });

  it('attaches Bearer token header on Axios requests when token exists', async () => {
    tokenStorage.setToken('bearer-check-token');
    const adapterSpy = vi.fn().mockResolvedValue({
      data: { success: true, data: null },
      status: 200,
      statusText: 'OK',
      headers: {},
      config: {},
    });

    await apiClient.get('/auth/me', { adapter: adapterSpy });

    expect(adapterSpy).toHaveBeenCalledTimes(1);
    const requestConfig = adapterSpy.mock.calls[0][0];
    expect(requestConfig.headers.Authorization).toBe('Bearer bearer-check-token');
  });

  it('normalizes VITE_API_BASE_URL without trailing slashes for Vercel deployments', () => {
    expect(resolveApiBaseUrl(undefined)).toBe('/api');
    expect(resolveApiBaseUrl('   ')).toBe('/api');
    expect(resolveApiBaseUrl('https://planora-api.example.com/api/')).toBe(
      'https://planora-api.example.com/api'
    );
    expect(resolveApiBaseUrl(' https://planora-api.example.com/api/// ')).toBe(
      'https://planora-api.example.com/api'
    );
  });
});
