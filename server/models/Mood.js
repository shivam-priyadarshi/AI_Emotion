const mongoose = require('mongoose');

const moodSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  score: {
    type: Number,
    required: true,
    min: 1,
    max: 5,
    validate: {
      validator: Number.isInteger,
      message: 'Mood score must be an integer between 1 and 5'
    }
  },
  emoji: {
    type: String,
    required: true,
    enum: ['😞', '😐', '🙂', '😄', '😍'],
    default: '😐'
  },
  note: {
    type: String,
    maxlength: [500, 'Note cannot be more than 500 characters'],
    trim: true
  },
  sentiment: {
    type: String,
    enum: ['positive', 'neutral', 'negative'],
    default: 'neutral'
  },
  activities: [{
    type: String,
    enum: [
      'exercise', 'work', 'social', 'family', 'hobby', 
      'rest', 'travel', 'food', 'music', 'reading',
      'gaming', 'outdoor', 'creative', 'learning', 'other'
    ]
  }],
  tags: [{
    type: String,
    trim: true,
    maxlength: 20
  }],
  location: {
    type: String,
    trim: true,
    maxlength: 100
  },
  weather: {
    type: String,
    trim: true,
    maxlength: 50
  },
  isPublic: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Compound index for efficient queries
moodSchema.index({ user: 1, createdAt: -1 });
moodSchema.index({ user: 1, score: 1 });
moodSchema.index({ user: 1, sentiment: 1 });

// Pre-save middleware to set emoji based on score
moodSchema.pre('save', function(next) {
  const emojiMap = {
    1: '😞',
    2: '😐', 
    3: '🙂',
    4: '😄',
    5: '😍'
  };
  
  this.emoji = emojiMap[this.score] || '😐';
  
  // Auto-set sentiment based on score
  if (this.score >= 4) {
    this.sentiment = 'positive';
  } else if (this.score <= 2) {
    this.sentiment = 'negative';
  } else {
    this.sentiment = 'neutral';
  }
  
  next();
});

// Static method to get mood statistics for a user
moodSchema.statics.getUserStats = async function(userId, days = 30) {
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
        averageScore: { $avg: '$score' },
        highestScore: { $max: '$score' },
        lowestScore: { $min: '$score' },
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
    averageScore: 0,
    highestScore: 0,
    lowestScore: 0,
    positiveCount: 0,
    negativeCount: 0,
    neutralCount: 0
  };
};

// Static method to get mood trends
moodSchema.statics.getMoodTrends = async function(userId, days = 7) {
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
        averageScore: { $avg: '$score' },
        count: { $sum: 1 },
        sentiment: {
          $push: '$sentiment'
        }
      }
    },
    {
      $sort: { '_id': 1 }
    }
  ]);
};

// Static method to get current streak
moodSchema.statics.getCurrentStreak = async function(userId) {
  const entries = await this.find({ user: userId })
    .sort({ createdAt: -1 })
    .limit(30);
  
  if (entries.length === 0) return 0;
  
  let streak = 0;
  let currentDate = new Date();
  currentDate.setHours(0, 0, 0, 0);
  
  for (let i = 0; i < entries.length; i++) {
    const entryDate = new Date(entries[i].createdAt);
    entryDate.setHours(0, 0, 0, 0);
    
    const diffDays = Math.floor((currentDate - entryDate) / (1000 * 60 * 60 * 24));
    
    if (diffDays === streak) {
      streak++;
    } else {
      break;
    }
  }
  
  return streak;
};

// Instance method to get mood description
moodSchema.methods.getMoodDescription = function() {
  const descriptions = {
    1: 'Very Low - Feeling down or distressed',
    2: 'Low - Not feeling great',
    3: 'Okay - Feeling neutral or okay',
    4: 'Good - Feeling positive and happy',
    5: 'Excellent - Feeling amazing and joyful'
  };
  
  return descriptions[this.score] || 'Unknown mood';
};

module.exports = mongoose.model('Mood', moodSchema); 