import api from './api';

export const chatService = {
  async sendMessage(message, conversationId = null) {
    try {
      const response = await api.post('/chat/send', {
        message,
        conversationId
      });
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to send message');
    }
  },

  async getConversation() {
    try {
      const response = await api.get('/chat/conversation');
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to load conversation');
    }
  },

  async startNewConversation() {
    try {
      const response = await api.post('/chat/conversation');
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to start new conversation');
    }
  },

  async deleteConversation(conversationId) {
    try {
      const response = await api.delete(`/chat/conversation/${conversationId}`);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to delete conversation');
    }
  },

  async getConversationHistory(limit = 50) {
    try {
      const response = await api.get('/chat/history', {
        params: { limit }
      });
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to load conversation history');
    }
  },

  async analyzeSentiment(message) {
    try {
      const response = await api.post('/chat/sentiment', { message });
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to analyze sentiment');
    }
  }
}; 