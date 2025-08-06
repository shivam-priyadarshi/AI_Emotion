const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  role: {
    type: String,
    required: true,
    enum: ['user', 'assistant', 'system']
  },
  content: {
    type: String,
    required: true,
    maxlength: [4000, 'Message content cannot exceed 4000 characters']
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  sentiment: {
    type: String,
    enum: ['positive', 'neutral', 'negative'],
    default: 'neutral'
  },
  tokens: {
    type: Number,
    default: 0
  }
});

const chatSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  title: {
    type: String,
    default: 'New Conversation',
    maxlength: [100, 'Title cannot exceed 100 characters']
  },
  messages: [messageSchema],
  summary: {
    type: String,
    maxlength: [500, 'Summary cannot exceed 500 characters']
  },
  mood: {
    type: Number,
    min: 1,
    max: 5,
    validate: {
      validator: Number.isInteger,
      message: 'Mood must be an integer between 1 and 5'
    }
  },
  tags: [{
    type: String,
    trim: true,
    maxlength: 20
  }],
  isActive: {
    type: Boolean,
    default: true
  },
  totalTokens: {
    type: Number,
    default: 0
  },
  averageSentiment: {
    type: String,
    enum: ['positive', 'neutral', 'negative'],
    default: 'neutral'
  },
  duration: {
    type: Number, // in minutes
    default: 0
  }
}, {
  timestamps: true
});

// Indexes for efficient queries
chatSchema.index({ user: 1, createdAt: -1 });
chatSchema.index({ user: 1, isActive: 1 });
chatSchema.index({ user: 1, tags: 1 });

// Pre-save middleware to update derived fields
chatSchema.pre('save', function(next) {
  if (this.messages.length > 0) {
    // Calculate total tokens
    this.totalTokens = this.messages.reduce((sum, msg) => sum + (msg.tokens || 0), 0);
    
    // Calculate average sentiment
    const sentiments = this.messages.map(msg => msg.sentiment);
    const positiveCount = sentiments.filter(s => s === 'positive').length;
    const negativeCount = sentiments.filter(s => s === 'negative').length;
    
    if (positiveCount > negativeCount) {
      this.averageSentiment = 'positive';
    } else if (negativeCount > positiveCount) {
      this.averageSentiment = 'negative';
    } else {
      this.averageSentiment = 'neutral';
    }
    
    // Calculate duration if we have multiple messages
    if (this.messages.length >= 2) {
      const firstMessage = this.messages[0].timestamp;
      const lastMessage = this.messages[this.messages.length - 1].timestamp;
      this.duration = Math.round((lastMessage - firstMessage) / (1000 * 60)); // Convert to minutes
    }
  }
  next();
});

// Static method to get chat statistics for a user
chatSchema.statics.getUserStats = async function(userId, days = 30) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  
  const stats = await this.aggregate([
    {
      $match: {
        user: mongoose.Types.ObjectId(userId),
        createdAt: { $gte: startDate }
      }
    },
    {
      $group: {
        _id: null,
        totalConversations: { $sum: 1 },
        totalMessages: { $sum: { $size: '$messages' } },
        totalTokens: { $sum: '$totalTokens' },
        averageDuration: { $avg: '$duration' },
        positiveConversations: {
          $sum: { $cond: [{ $eq: ['$averageSentiment', 'positive'] }, 1, 0] }
        },
        negativeConversations: {
          $sum: { $cond: [{ $eq: ['$averageSentiment', 'negative'] }, 1, 0] }
        },
        neutralConversations: {
          $sum: { $cond: [{ $eq: ['$averageSentiment', 'neutral'] }, 1, 0] }
        }
      }
    }
  ]);
  
  return stats[0] || {
    totalConversations: 0,
    totalMessages: 0,
    totalTokens: 0,
    averageDuration: 0,
    positiveConversations: 0,
    negativeConversations: 0,
    neutralConversations: 0
  };
};

// Static method to get recent conversations
chatSchema.statics.getRecentConversations = async function(userId, limit = 10) {
  return await this.find({ user: userId, isActive: true })
    .sort({ updatedAt: -1 })
    .limit(limit)
    .select('title messages createdAt updatedAt averageSentiment')
    .populate('user', 'name');
};

// Static method to search conversations
chatSchema.statics.searchConversations = async function(userId, query, options = {}) {
  const { page = 1, limit = 10 } = options;
  
  const searchQuery = {
    user: userId,
    $or: [
      { title: { $regex: query, $options: 'i' } },
      { 'messages.content': { $regex: query, $options: 'i' } },
      { tags: { $in: [new RegExp(query, 'i')] } }
    ]
  };
  
  const skip = (page - 1) * limit;
  
  const [conversations, total] = await Promise.all([
    this.find(searchQuery)
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .select('-__v'),
    this.countDocuments(searchQuery)
  ]);
  
  return {
    conversations,
    total,
    page,
    totalPages: Math.ceil(total / limit),
    hasNext: page * limit < total,
    hasPrev: page > 1
  };
};

// Instance method to add a message
chatSchema.methods.addMessage = function(role, content, sentiment = 'neutral', tokens = 0) {
  this.messages.push({
    role,
    content,
    sentiment,
    tokens,
    timestamp: new Date()
  });
  
  // Update title if it's the first user message
  if (role === 'user' && this.messages.length === 1) {
    this.title = content.length > 50 ? content.substring(0, 50) + '...' : content;
  }
  
  return this.save();
};

// Instance method to get conversation summary
chatSchema.methods.generateSummary = function() {
  if (this.messages.length === 0) return '';
  
  const userMessages = this.messages.filter(msg => msg.role === 'user');
  if (userMessages.length === 0) return '';
  
  const firstMessage = userMessages[0].content;
  this.summary = firstMessage.length > 100 ? firstMessage.substring(0, 100) + '...' : firstMessage;
  
  return this.save();
};

// Instance method to close conversation
chatSchema.methods.closeConversation = function() {
  this.isActive = false;
  return this.save();
};

// Instance method to get conversation insights
chatSchema.methods.getInsights = function() {
  const userMessages = this.messages.filter(msg => msg.role === 'user');
  const assistantMessages = this.messages.filter(msg => msg.role === 'assistant');
  
  return {
    totalMessages: this.messages.length,
    userMessages: userMessages.length,
    assistantMessages: assistantMessages.length,
    averageSentiment: this.averageSentiment,
    duration: this.duration,
    totalTokens: this.totalTokens,
    messageFrequency: this.duration > 0 ? this.messages.length / this.duration : 0
  };
};

module.exports = mongoose.model('Chat', chatSchema); 