const mongoose = require('mongoose');

const journalSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true,
    maxlength: [100, 'Title cannot be more than 100 characters']
  },
  content: {
    type: String,
    required: [true, 'Content is required'],
    maxlength: [10000, 'Content cannot be more than 10,000 characters']
  },
  summary: {
    type: String,
    maxlength: [500, 'Summary cannot be more than 500 characters'],
    trim: true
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
  isPublic: {
    type: Boolean,
    default: false
  },
  isFavorite: {
    type: Boolean,
    default: false
  },
  wordCount: {
    type: Number,
    default: 0
  },
  readingTime: {
    type: Number,
    default: 0
  },
  sentiment: {
    type: String,
    enum: ['positive', 'neutral', 'negative'],
    default: 'neutral'
  },
  aiGenerated: {
    summary: {
      type: Boolean,
      default: false
    },
    tags: {
      type: Boolean,
      default: false
    },
    sentiment: {
      type: Boolean,
      default: false
    }
  }
}, {
  timestamps: true
});

// Indexes for efficient queries
journalSchema.index({ user: 1, createdAt: -1 });
journalSchema.index({ user: 1, isFavorite: 1 });
journalSchema.index({ user: 1, tags: 1 });
journalSchema.index({ user: 1, sentiment: 1 });

// Pre-save middleware to calculate word count and reading time
journalSchema.pre('save', function(next) {
  if (this.isModified('content')) {
    // Calculate word count
    this.wordCount = this.content.trim().split(/\s+/).length;
    
    // Calculate reading time (average 200 words per minute)
    this.readingTime = Math.ceil(this.wordCount / 200);
  }
  next();
});

// Static method to get journal statistics for a user
journalSchema.statics.getUserStats = async function(userId, days = 30) {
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
        totalEntries: { $sum: 1 },
        totalWords: { $sum: '$wordCount' },
        totalReadingTime: { $sum: '$readingTime' },
        averageWords: { $avg: '$wordCount' },
        favoriteCount: {
          $sum: { $cond: ['$isFavorite', 1, 0] }
        },
        positiveCount: {
          $sum: { $cond: [{ $eq: ['$sentiment', 'positive'] }, 1, 0] }
        },
        negativeCount: {
          $sum: { $cond: [{ $eq: ['$sentiment', 'negative'] }, 1, 0] }
        },
        neutralCount: {
          $sum: { $cond: [{ $eq: ['$sentiment', 'neutral'] }, 1, 0] }
        }
      }
    }
  ]);
  
  return stats[0] || {
    totalEntries: 0,
    totalWords: 0,
    totalReadingTime: 0,
    averageWords: 0,
    favoriteCount: 0,
    positiveCount: 0,
    negativeCount: 0,
    neutralCount: 0
  };
};

// Static method to get journal trends
journalSchema.statics.getJournalTrends = async function(userId, days = 7) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  
  return await this.aggregate([
    {
      $match: {
        user: mongoose.Types.ObjectId(userId),
        createdAt: { $gte: startDate }
      }
    },
    {
      $group: {
        _id: {
          $dateToString: { format: '%Y-%m-%d', date: '$createdAt' }
        },
        entries: { $sum: 1 },
        words: { $sum: '$wordCount' },
        readingTime: { $sum: '$readingTime' },
        averageMood: { $avg: '$mood' }
      }
    },
    {
      $sort: { '_id': 1 }
    }
  ]);
};

// Static method to search journals
journalSchema.statics.searchJournals = async function(userId, query, options = {}) {
  const { page = 1, limit = 10, sortBy = 'createdAt', sortOrder = -1 } = options;
  
  const searchQuery = {
    user: userId,
    $or: [
      { title: { $regex: query, $options: 'i' } },
      { content: { $regex: query, $options: 'i' } },
      { tags: { $in: [new RegExp(query, 'i')] } }
    ]
  };
  
  const skip = (page - 1) * limit;
  
  const [journals, total] = await Promise.all([
    this.find(searchQuery)
      .sort({ [sortBy]: sortOrder })
      .skip(skip)
      .limit(limit)
      .select('-__v'),
    this.countDocuments(searchQuery)
  ]);
  
  return {
    journals,
    total,
    page,
    totalPages: Math.ceil(total / limit),
    hasNext: page * limit < total,
    hasPrev: page > 1
  };
};

// Static method to get popular tags
journalSchema.statics.getPopularTags = async function(userId, limit = 10) {
  return await this.aggregate([
    {
      $match: { user: mongoose.Types.ObjectId(userId) }
    },
    {
      $unwind: '$tags'
    },
    {
      $group: {
        _id: '$tags',
        count: { $sum: 1 }
      }
    },
    {
      $sort: { count: -1 }
    },
    {
      $limit: limit
    }
  ]);
};

// Instance method to generate AI summary
journalSchema.methods.generateAISummary = async function() {
  // This would integrate with OpenAI API
  // For now, return a simple summary
  const words = this.content.split(' ').slice(0, 20);
  this.summary = words.join(' ') + (this.content.split(' ').length > 20 ? '...' : '');
  this.aiGenerated.summary = true;
  return this.save();
};

// Instance method to analyze sentiment
journalSchema.methods.analyzeSentiment = async function() {
  // This would integrate with sentiment analysis API
  // For now, use simple keyword-based analysis
  const positiveWords = ['happy', 'joy', 'excited', 'great', 'wonderful', 'amazing', 'love', 'good'];
  const negativeWords = ['sad', 'angry', 'frustrated', 'terrible', 'awful', 'hate', 'bad', 'worried'];
  
  const content = this.content.toLowerCase();
  let positiveCount = 0;
  let negativeCount = 0;
  
  positiveWords.forEach(word => {
    if (content.includes(word)) positiveCount++;
  });
  
  negativeWords.forEach(word => {
    if (content.includes(word)) negativeCount++;
  });
  
  if (positiveCount > negativeCount) {
    this.sentiment = 'positive';
  } else if (negativeCount > positiveCount) {
    this.sentiment = 'negative';
  } else {
    this.sentiment = 'neutral';
  }
  
  this.aiGenerated.sentiment = true;
  return this.save();
};

module.exports = mongoose.model('Journal', journalSchema); 