import apiClient from './api.js';

export const subscriptionService = {
  async getMySubscriptions() {
    const response = await apiClient.get('/subscriptions/my');
    return response.data?.data;
  },

  async getById(id) {
    const response = await apiClient.get(`/subscriptions/${id}`);
    return response.data?.data;
  },

  async createSubscription({ planId, billingCycle }) {
    const response = await apiClient.post('/subscriptions', { planId, billingCycle });
    return response.data?.data;
  },

  async upgradeSubscription(id, { targetPlanId, billingCycle }) {
    const response = await apiClient.put(`/subscriptions/${id}/upgrade`, {
      targetPlanId,
      billingCycle,
    });
    return response.data?.data;
  },

  async downgradeSubscription(id, { targetPlanId, billingCycle }) {
    const response = await apiClient.put(`/subscriptions/${id}/downgrade`, {
      targetPlanId,
      billingCycle,
    });
    return response.data?.data;
  },

  async cancelSubscription(id) {
    const response = await apiClient.put(`/subscriptions/${id}/cancel`);
    return response.data?.data;
  },
};
