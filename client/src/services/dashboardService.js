import api from './api';

export const dashboardService = {
  async getDashboardData() {
    try {
      const response = await api.get('/dashboard');
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to load dashboard data');
    }
  },

  async getStats() {
    try {
      const response = await api.get('/dashboard/stats');
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to load statistics');
    }
  },

  async getRecentActivity() {
    try {
      const response = await api.get('/dashboard/recent');
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to load recent activity');
    }
  }
}; 