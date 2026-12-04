import apiClient from './api.js';

export const planService = {
  async getPlans() {
    const response = await apiClient.get('/plans');
    return response.data?.data || [];
  },

  async getPlanById(id) {
    const response = await apiClient.get(`/plans/${id}`);
    return response.data?.data;
  },
};
