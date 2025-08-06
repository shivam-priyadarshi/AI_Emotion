import api from './api';

export const journalService = {
  async getEntries() {
    try {
      const response = await api.get('/journal');
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to load journal entries');
    }
  },

  async addEntry(entryData) {
    try {
      const response = await api.post('/journal', entryData);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to add journal entry');
    }
  },

  async updateEntry(entryId, entryData) {
    try {
      const response = await api.put(`/journal/${entryId}`, entryData);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to update journal entry');
    }
  },

  async deleteEntry(entryId) {
    try {
      const response = await api.delete(`/journal/${entryId}`);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to delete journal entry');
    }
  },

  async getEntry(entryId) {
    try {
      const response = await api.get(`/journal/${entryId}`);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to load journal entry');
    }
  },

  async summarizeEntry(entryId) {
    try {
      const response = await api.post(`/journal/${entryId}/summarize`);
      return response.data.summary;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to generate summary');
    }
  },

  async searchEntries(query) {
    try {
      const response = await api.get('/journal/search', {
        params: { q: query }
      });
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to search journal entries');
    }
  },

  async getJournalStats() {
    try {
      const response = await api.get('/journal/stats');
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to load journal statistics');
    }
  },

  async exportEntries(format = 'json') {
    try {
      const response = await api.get('/journal/export', {
        params: { format },
        responseType: 'blob'
      });
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to export journal entries');
    }
  }
}; 