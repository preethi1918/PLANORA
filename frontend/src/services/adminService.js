import apiClient from './api.js';

export const adminService = {
  async getDashboard() {
    const response = await apiClient.get('/admin/dashboard');
    return response.data.data;
  },

  async listUsers({ search = '', status = '', page = 0, size = 20 } = {}) {
    const params = { page, size };
    if (search && search.trim()) params.search = search.trim();
    if (status && status !== 'ALL') params.status = status;
    const response = await apiClient.get('/admin/users', { params });
    return response.data.data;
  },

  async getUserDetails(userId) {
    const response = await apiClient.get(`/admin/users/${userId}`);
    return response.data.data;
  },

  async updateUserStatus(userId, status) {
    const response = await apiClient.put(`/admin/users/${userId}/status`, { status });
    return response.data.data;
  },

  async listPlans() {
    const response = await apiClient.get('/admin/plans');
    return response.data.data;
  },

  async createPlan(payload) {
    const response = await apiClient.post('/admin/plans', payload);
    return response.data.data;
  },

  async updatePlan(planId, payload) {
    const response = await apiClient.put(`/admin/plans/${planId}`, payload);
    return response.data.data;
  },

  async updatePlanAvailability(planId, active) {
    const response = await apiClient.patch(`/admin/plans/${planId}/availability`, { active });
    return response.data.data;
  },

  async listSubscriptions({ search = '', status = '', page = 0, size = 20 } = {}) {
    const params = { page, size };
    if (search && search.trim()) params.search = search.trim();
    if (status && status !== 'ALL') params.status = status;
    const response = await apiClient.get('/admin/subscriptions', { params });
    return response.data.data;
  },

  async getAnalytics() {
    const response = await apiClient.get('/admin/analytics');
    return response.data.data;
  },
};
