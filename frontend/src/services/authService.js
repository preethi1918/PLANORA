import apiClient, { tokenStorage } from './api.js';

export const authService = {
  async login(credentials) {
    const response = await apiClient.post('/auth/login', credentials);
    const data = response.data?.data;
    if (data?.token) {
      tokenStorage.setToken(data.token);
      tokenStorage.setUser(data.user || null);
    }
    return data;
  },

  async register(payload) {
    const response = await apiClient.post('/auth/register', payload);
    const data = response.data?.data;
    if (data?.token) {
      tokenStorage.setToken(data.token);
      tokenStorage.setUser(data.user || null);
    }
    return data;
  },

  async getCurrentUser() {
    const response = await apiClient.get('/auth/me');
    const user = response.data?.data;
    if (user) {
      tokenStorage.setUser(user);
    }
    return user;
  },

  async logout() {
    try {
      if (tokenStorage.getToken()) {
        await apiClient.post('/auth/logout');
      }
    } catch {
      // Stateless JWT logout clears client credentials even if server call fails
    } finally {
      tokenStorage.clear();
    }
  },
};
