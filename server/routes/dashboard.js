const express = require('express');
const Mood = require('../models/Mood');
const Journal = require('../models/Journal');
const Chat = require('../models/Chat');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/dashboard/overview
// @desc    Get dashboard overview with key metrics
// @access  Private
router.get('/overview', authenticateToken, async (req, res) => {
  try {
    const userId = req.user._id;
    const { days = 30 } = req.query;

    // Get stats from all models
    const [moodStats, journalStats, chatStats, moodTrends, journalTrends] = await Promise.all([
      Mood.getUserStats(userId, parseInt(days)),
      Journal.getUserStats(userId, parseInt(days)),
      Chat.getUserStats(userId, parseInt(days)),
      Mood.getMoodTrends(userId, 7),
      Journal.getJournalTrends(userId, 7)
    ]);

    // Calculate overall wellness score (0-100)
    const wellnessScore = calculateWellnessScore(moodStats, journalStats, chatStats);

    // Get recent activity
    const recentActivity = await getRecentActivity(userId, 10);

    // Get insights
    const insights = generateInsights(moodStats, journalStats, chatStats, moodTrends);

    res.json({
      success: true,
      data: {
        overview: {
          wellnessScore,
          period: `${days} days`,
          lastUpdated: new Date().toISOString()
        },
        stats: {
          mood: moodStats,
          journal: journalStats,
          chat: chatStats
        },
        trends: {
          mood: moodTrends,
          journal: journalTrends
        },
        recentActivity,
        insights
      }
    });
  } catch (error) {
    console.error('Dashboard overview error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching dashboard overview'
    });
  }
});

// @route   GET /api/dashboard/analytics
// @desc    Get detailed analytics
// @access  Private
router.get('/analytics', authenticateToken, async (req, res) => {
  try {
    const userId = req.user._id;
    const { days = 30, type = 'all' } = req.query;

    let analytics = {};

    if (type === 'all' || type === 'mood') {
      const [moodStats, moodTrends, currentStreak] = await Promise.all([
        Mood.getUserStats(userId, parseInt(days)),
        Mood.getMoodTrends(userId, parseInt(days)),
        Mood.getCurrentStreak(userId)
      ]);

      analytics.mood = {
        stats: moodStats,
        trends: moodTrends,
        currentStreak,
        insights: generateMoodInsights(moodStats, moodTrends)
      };
    }

    if (type === 'all' || type === 'journal') {
      const [journalStats, journalTrends, popularTags] = await Promise.all([
        Journal.getUserStats(userId, parseInt(days)),
        Journal.getJournalTrends(userId, parseInt(days)),
        Journal.getPopularTags(userId, 10)
      ]);

      analytics.journal = {
        stats: journalStats,
        trends: journalTrends,
        popularTags,
        insights: generateJournalInsights(journalStats, journalTrends)
      };
    }

    if (type === 'all' || type === 'chat') {
      const chatStats = await Chat.getUserStats(userId, parseInt(days));
      const recentConversations = await Chat.getRecentConversations(userId, 5);

      analytics.chat = {
        stats: chatStats,
        recentConversations,
        insights: generateChatInsights(chatStats)
      };
    }

    res.json({
      success: true,
      data: {
        analytics,
        period: `${days} days`,
        generatedAt: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('Dashboard analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching analytics'
    });
  }
});

// @route   GET /api/dashboard/progress
// @desc    Get user progress and achievements
// @access  Private
router.get('/progress', authenticateToken, async (req, res) => {
  try {
    const userId = req.user._id;

    // Get user stats
    const user = req.user;

    // Calculate achievements
    const achievements = calculateAchievements(user);

    // Get progress metrics
    const progress = await calculateProgress(userId);

    // Get streaks
    const moodStreak = await Mood.getCurrentStreak(userId);

    res.json({
      success: true,
      data: {
        achievements,
        progress,
        streaks: {
          mood: moodStreak,
          longestMood: user.stats.longestStreak
        },
        stats: user.stats
      }
    });
  } catch (error) {
    console.error('Dashboard progress error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching progress data'
    });
  }
});

// @route   GET /api/dashboard/activity
// @desc    Get recent user activity
// @access  Private
router.get('/activity', authenticateToken, async (req, res) => {
  try {
    const userId = req.user._id;
    const { limit = 20, type = 'all' } = req.query;

    const activity = await getRecentActivity(userId, parseInt(limit), type);

    res.json({
      success: true,
      data: {
        activity,
        total: activity.length
      }
    });
  } catch (error) {
    console.error('Dashboard activity error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching activity data'
    });
  }
});

// Helper function to calculate wellness score
function calculateWellnessScore(moodStats, journalStats, chatStats) {
  let score = 0;
  let factors = 0;

  // Mood factor (40% weight)
  if (moodStats.averageScore > 0) {
    score += (moodStats.averageScore / 5) * 40;
    factors++;
  }

  // Journal factor (30% weight)
  if (journalStats.totalEntries > 0) {
    const journalScore = Math.min(journalStats.totalEntries / 30, 1); // Normalize to 30 entries
    score += journalScore * 30;
    factors++;
  }

  // Chat factor (20% weight)
  if (chatStats.totalConversations > 0) {
    const chatScore = Math.min(chatStats.totalConversations / 10, 1); // Normalize to 10 conversations
    score += chatScore * 20;
    factors++;
  }

  // Consistency factor (10% weight)
  if (moodStats.totalEntries > 0) {
    const consistencyScore = Math.min(moodStats.totalEntries / 30, 1);
    score += consistencyScore * 10;
    factors++;
  }

  return factors > 0 ? Math.round(score) : 0;
}

// Helper function to get recent activity
async function getRecentActivity(userId, limit = 10, type = 'all') {
  const activities = [];

  if (type === 'all' || type === 'mood') {
    const recentMoods = await Mood.find({ user: userId })
      .sort({ createdAt: -1 })
      .limit(Math.ceil(limit / 3))
      .select('score emoji note createdAt');

    recentMoods.forEach(mood => {
      activities.push({
        type: 'mood',
        id: mood._id,
        title: `Mood: ${mood.emoji}`,
        description: mood.note || `Rated mood as ${mood.score}/5`,
        timestamp: mood.createdAt,
        data: {
          score: mood.score,
          emoji: mood.emoji
        }
      });
    });
  }

  if (type === 'all' || type === 'journal') {
    const recentJournals = await Journal.find({ user: userId })
      .sort({ createdAt: -1 })
      .limit(Math.ceil(limit / 3))
      .select('title content createdAt');

    recentJournals.forEach(journal => {
      activities.push({
        type: 'journal',
        id: journal._id,
        title: journal.title,
        description: journal.content.substring(0, 100) + (journal.content.length > 100 ? '...' : ''),
        timestamp: journal.createdAt,
        data: {
          wordCount: journal.wordCount
        }
      });
    });
  }

  if (type === 'all' || type === 'chat') {
    const recentChats = await Chat.find({ user: userId })
      .sort({ updatedAt: -1 })
      .limit(Math.ceil(limit / 3))
      .select('title messages updatedAt');

    recentChats.forEach(chat => {
      const lastMessage = chat.messages[chat.messages.length - 1];
      activities.push({
        type: 'chat',
        id: chat._id,
        title: chat.title,
        description: lastMessage ? lastMessage.content.substring(0, 100) + (lastMessage.content.length > 100 ? '...' : '') : 'New conversation',
        timestamp: chat.updatedAt,
        data: {
          messageCount: chat.messages.length
        }
      });
    });
  }

  // Sort by timestamp and limit
  return activities
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    .slice(0, limit);
}

// Helper function to generate insights
function generateInsights(moodStats, journalStats, chatStats, moodTrends) {
  const insights = [];

  // Mood insights
  if (moodStats.averageScore > 0) {
    if (moodStats.averageScore >= 4) {
      insights.push({
        type: 'positive',
        category: 'mood',
        title: 'Great Mood Trend',
        message: 'Your average mood has been quite positive lately!'
      });
    } else if (moodStats.averageScore <= 2) {
      insights.push({
        type: 'concern',
        category: 'mood',
        title: 'Mood Support',
        message: 'Consider reaching out to friends, family, or a mental health professional for support.'
      });
    }
  }

  // Journal insights
  if (journalStats.totalEntries > 0) {
    if (journalStats.totalEntries >= 20) {
      insights.push({
        type: 'positive',
        category: 'journal',
        title: 'Consistent Journaling',
        message: 'Great job maintaining a regular journaling habit!'
      });
    }
  }

  // Chat insights
  if (chatStats.totalConversations > 0) {
    insights.push({
      type: 'positive',
      category: 'chat',
      title: 'Active Engagement',
      message: 'You\'ve been actively engaging with your AI companion.'
    });
  }

  return insights;
}

// Helper function to generate mood insights
function generateMoodInsights(stats, trends) {
  const insights = [];

  if (stats.averageScore > 0) {
    insights.push({
      metric: 'Average Mood',
      value: stats.averageScore.toFixed(1),
      trend: stats.averageScore >= 4 ? 'positive' : stats.averageScore <= 2 ? 'negative' : 'neutral'
    });
  }

  if (stats.totalEntries > 0) {
    insights.push({
      metric: 'Total Entries',
      value: stats.totalEntries,
      trend: 'neutral'
    });
  }

  return insights;
}

// Helper function to generate journal insights
function generateJournalInsights(stats, trends) {
  const insights = [];

  if (stats.totalEntries > 0) {
    insights.push({
      metric: 'Total Entries',
      value: stats.totalEntries,
      trend: 'neutral'
    });
  }

  if (stats.averageWords > 0) {
    insights.push({
      metric: 'Average Words',
      value: Math.round(stats.averageWords),
      trend: 'neutral'
    });
  }

  return insights;
}

// Helper function to generate chat insights
function generateChatInsights(stats) {
  const insights = [];

  if (stats.totalConversations > 0) {
    insights.push({
      metric: 'Total Conversations',
      value: stats.totalConversations,
      trend: 'neutral'
    });
  }

  if (stats.totalMessages > 0) {
    insights.push({
      metric: 'Total Messages',
      value: stats.totalMessages,
      trend: 'neutral'
    });
  }

  return insights;
}

// Helper function to calculate achievements
function calculateAchievements(user) {
  const achievements = [];

  // Mood achievements
  if (user.stats.totalMoodEntries >= 7) {
    achievements.push({
      id: 'mood_week',
      title: 'Week Warrior',
      description: 'Tracked mood for 7 days',
      icon: '📅',
      unlocked: true,
      unlockedAt: user.createdAt
    });
  }

  if (user.stats.totalMoodEntries >= 30) {
    achievements.push({
      id: 'mood_month',
      title: 'Monthly Master',
      description: 'Tracked mood for 30 days',
      icon: '📊',
      unlocked: true,
      unlockedAt: user.createdAt
    });
  }

  // Journal achievements
  if (user.stats.totalJournalEntries >= 10) {
    achievements.push({
      id: 'journal_beginner',
      title: 'Journal Journey',
      description: 'Wrote 10 journal entries',
      icon: '📝',
      unlocked: true,
      unlockedAt: user.createdAt
    });
  }

  // Chat achievements
  if (user.stats.totalChatMessages >= 50) {
    achievements.push({
      id: 'chat_enthusiast',
      title: 'Chat Enthusiast',
      description: 'Sent 50 messages to AI companion',
      icon: '💬',
      unlocked: true,
      unlockedAt: user.createdAt
    });
  }

  return achievements;
}

// Helper function to calculate progress
async function calculateProgress(userId) {
  const progress = {
    mood: {
      current: 0,
      target: 30,
      percentage: 0
    },
    journal: {
      current: 0,
      target: 20,
      percentage: 0
    },
    chat: {
      current: 0,
      target: 10,
      percentage: 0
    }
  };

  // Get current month stats
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const [moodCount, journalCount, chatCount] = await Promise.all([
    Mood.countDocuments({ user: userId, createdAt: { $gte: startOfMonth } }),
    Journal.countDocuments({ user: userId, createdAt: { $gte: startOfMonth } }),
    Chat.countDocuments({ user: userId, createdAt: { $gte: startOfMonth } })
  ]);

  progress.mood.current = moodCount;
  progress.mood.percentage = Math.min((moodCount / progress.mood.target) * 100, 100);

  progress.journal.current = journalCount;
  progress.journal.percentage = Math.min((journalCount / progress.journal.target) * 100, 100);

  progress.chat.current = chatCount;
  progress.chat.percentage = Math.min((chatCount / progress.chat.target) * 100, 100);

  return progress;
}

module.exports = router; 