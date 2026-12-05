import axios from 'axios';

const TOKEN_KEY = 'planora_auth_token';
const USER_KEY = 'planora_auth_user';

export const tokenStorage = {
  getToken() {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  setToken(token) {
    try {
      if (token) {
        localStorage.setItem(TOKEN_KEY, token);
      } else {
        localStorage.removeItem(TOKEN_KEY);
      }
    } catch {
      // ignore storage errors in restricted contexts
    }
  },
  getUser() {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },
  setUser(user) {
    try {
      if (user) {
        localStorage.setItem(USER_KEY, JSON.stringify(user));
      } else {
        localStorage.removeItem(USER_KEY);
      }
    } catch {
      // ignore storage errors
    }
  },
  clear() {
    try {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    } catch {
      // ignore storage errors
    }
  },
};

export function resolveApiBaseUrl(rawUrl) {
  const trimmed = typeof rawUrl === 'string' ? rawUrl.trim() : '';
  if (!trimmed) {
    return '/api';
  }
  const normalized = trimmed.replace(/\/+$/, '');
  return normalized || '/api';
}

const API_BASE_URL = resolveApiBaseUrl(import.meta.env.VITE_API_BASE_URL);

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

export function extractApiError(error, fallbackMessage = 'Something went wrong. Please try again.') {
  const payload = error?.response?.data;
  if (payload) {
    if (payload.errors && typeof payload.errors === 'object') {
      const firstError = Object.values(payload.errors)[0];
      if (firstError) return String(firstError);
    }
    if (payload.message) {
      return String(payload.message);
    }
  }
  if (error?.message) {
    return error.message;
  }
  return fallbackMessage;
}

apiClient.interceptors.request.use(
  (config) => {
    const token = tokenStorage.getToken();
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const requestUrl = error?.config?.url || '';
    const isAuthEndpoint =
      requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');

    if (status === 401 && !isAuthEndpoint) {
      tokenStorage.clear();
      if (typeof unauthorizedHandler === 'function') {
        unauthorizedHandler();
      }
    }

    const enrichedError = new Error(extractApiError(error));
    enrichedError.status = status;
    enrichedError.fieldErrors = error?.response?.data?.errors || null;
    enrichedError.original = error;
    return Promise.reject(enrichedError);
  }
);

export default apiClient;
