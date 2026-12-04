import apiClient from './api.js';

export const userService = {
  async updateProfile({ fullName, company, jobTitle }) {
    const response = await apiClient.put('/users/me', {
      fullName,
      company: company || null,
      jobTitle: jobTitle || null,
    });
    return response.data?.data;
  },

  async changePassword({ currentPassword, newPassword, confirmPassword }) {
    const response = await apiClient.put('/users/me/password', {
      currentPassword,
      newPassword,
      confirmPassword,
    });
    return response.data;
  },
};
