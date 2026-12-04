import apiClient from './api.js';

export const billingService = {
  async getMyPayments({ status, from, to } = {}) {
    const params = {};
    if (status && status !== 'ALL') params.status = status;
    if (from) params.from = from;
    if (to) params.to = to;

    const response = await apiClient.get('/payments/my', { params });
    return response.data?.data || [];
  },

  async getPaymentById(id) {
    const response = await apiClient.get(`/payments/${id}`);
    return response.data?.data;
  },

  async getMyInvoices() {
    const response = await apiClient.get('/invoices/my');
    return response.data?.data || [];
  },

  async downloadInvoicePdf(id, invoiceNumber) {
    const response = await apiClient.get(`/invoices/${id}/download`, {
      responseType: 'blob',
    });
    const blob = new Blob([response.data], { type: 'application/pdf' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Planora-Invoice-${invoiceNumber || id}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
    return blob;
  },
};
