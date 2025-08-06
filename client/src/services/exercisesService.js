import api from './api';

export const exercisesService = {
  async getExercises() {
    try {
      const response = await api.get('/exercises');
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to load exercises');
    }
  },

  async getMeditations() {
    try {
      const response = await api.get('/exercises/meditations');
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to load meditations');
    }
  },

  async getBreathingExercises() {
    try {
      const response = await api.get('/exercises/breathing');
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to load breathing exercises');
    }
  },

  async getQuotes() {
    try {
      const response = await api.get('/exercises/quotes');
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to load quotes');
    }
  },

  async getRandomQuote() {
    try {
      const response = await api.get('/exercises/quotes/random');
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to load random quote');
    }
  },

  async startMeditation(meditationId) {
    try {
      const response = await api.post(`/exercises/meditations/${meditationId}/start`);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to start meditation');
    }
  },

  async completeMeditation(meditationId, duration) {
    try {
      const response = await api.post(`/exercises/meditations/${meditationId}/complete`, {
        duration
      });
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to complete meditation');
    }
  },

  async getExerciseStats() {
    try {
      const response = await api.get('/exercises/stats');
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to load exercise statistics');
    }
  },

  async getRecommendedExercises() {
    try {
      const response = await api.get('/exercises/recommended');
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to load recommended exercises');
    }
  }
}; 