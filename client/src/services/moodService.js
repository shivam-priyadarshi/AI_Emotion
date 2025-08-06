import api from './api';

export const moodService = {
  async getMoods() {
    try {
      const response = await api.get('/mood');
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to load mood entries');
    }
  },

  async addMood(moodData) {
    try {
      const response = await api.post('/mood', moodData);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to add mood entry');
    }
  },

  async updateMood(moodId, moodData) {
    try {
      const response = await api.put(`/mood/${moodId}`, moodData);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to update mood entry');
    }
  },

  async deleteMood(moodId) {
    try {
      const response = await api.delete(`/mood/${moodId}`);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to delete mood entry');
    }
  },

  async getMoodStats(days = 30) {
    try {
      const response = await api.get('/mood/stats', {
        params: { days }
      });
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to load mood statistics');
    }
  },

  async getMoodTrends(days = 7) {
    try {
      const response = await api.get('/mood/trends', {
        params: { days }
      });
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to load mood trends');
    }
  },

  async getMoodByDate(date) {
    try {
      const response = await api.get('/mood/date', {
        params: { date }
      });
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to load mood for date');
    }
  }
}; 