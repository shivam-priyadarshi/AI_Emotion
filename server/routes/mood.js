const express = require('express');
const { body, validationResult } = require('express-validator');
const Mood = require('../models/Mood');
const { authenticateToken, checkOwnership } = require('../middleware/auth');

const router = express.Router();

// Validation middleware
const validateMoodEntry = [
  body('score')
    .isInt({ min: 1, max: 5 })
    .withMessage('Mood score must be an integer between 1 and 5'),
  body('note')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Note cannot exceed 500 characters'),
  body('activities')
    .optional()
    .isArray()
    .withMessage('Activities must be an array'),
  body('activities.*')
    .optional()
    .isIn([
      'exercise', 'work', 'social', 'family', 'hobby', 
      'rest', 'travel', 'food', 'music', 'reading',
      'gaming', 'outdoor', 'creative', 'learning', 'other'
    ])
    .withMessage('Invalid activity type'),
  body('tags')
    .optional()
    .isArray()
    .withMessage('Tags must be an array'),
  body('tags.*')
    .optional()
    .trim()
    .isLength({ min: 1, max: 20 })
    .withMessage('Each tag must be between 1 and 20 characters'),
  body('location')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Location cannot exceed 100 characters'),
  body('weather')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Weather cannot exceed 50 characters'),
  body('isPublic')
    .optional()
    .isBoolean()
    .withMessage('isPublic must be a boolean value')
];

// @route   POST /api/mood
// @desc    Create a new mood entry
// @access  Private
router.post('/', [authenticateToken, ...validateMoodEntry], async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const {
      score,
      note,
      activities,
      tags,
      location,
      weather,
      isPublic
    } = req.body;

    const userId = req.user._id;

    // Check if user already has a mood entry for today
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const existingEntry = await Mood.findOne({
      user: userId,
      createdAt: {
        $gte: today,
        $lt: tomorrow
      }
    });

    if (existingEntry) {
      return res.status(400).json({
        success: false,
        message: 'You already have a mood entry for today. You can update it instead.'
      });
    }

    // Create new mood entry
    const moodEntry = new Mood({
      user: userId,
      score,
      note,
      activities,
      tags,
      location,
      weather,
      isPublic: isPublic || false
    });

    await moodEntry.save();

    // Update user stats
    await req.user.updateStats('mood');

    // Calculate and update average mood
    const stats = await Mood.getUserStats(userId, 30);
    if (stats.averageScore > 0) {
      await req.user.updateStats('averageMood', Math.round(stats.averageScore * 10) / 10);
    }

    // Update streak
    const currentStreak = await Mood.getCurrentStreak(userId);
    await req.user.updateStats('streak', currentStreak);

    res.status(201).json({
      success: true,
      message: 'Mood entry created successfully',
      data: {
        moodEntry: {
          id: moodEntry._id,
          score: moodEntry.score,
          emoji: moodEntry.emoji,
          note: moodEntry.note,
          sentiment: moodEntry.sentiment,
          activities: moodEntry.activities,
          tags: moodEntry.tags,
          location: moodEntry.location,
          weather: moodEntry.weather,
          isPublic: moodEntry.isPublic,
          createdAt: moodEntry.createdAt,
          description: moodEntry.getMoodDescription()
        }
      }
    });
  } catch (error) {
    console.error('Create mood entry error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating mood entry'
    });
  }
});

// @route   GET /api/mood
// @desc    Get user's mood entries
// @access  Private
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { page = 1, limit = 20, days, sentiment, score } = req.query;
    const userId = req.user._id;

    const query = { user: userId };

    // Filter by date range
    if (days) {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - parseInt(days));
      query.createdAt = { $gte: startDate };
    }

    // Filter by sentiment
    if (sentiment && ['positive', 'neutral', 'negative'].includes(sentiment)) {
      query.sentiment = sentiment;
    }

    // Filter by score
    if (score) {
      query.score = parseInt(score);
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [moodEntries, total] = await Promise.all([
      Mood.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .select('-__v'),
      Mood.countDocuments(query)
    ]);

    res.json({
      success: true,
      data: {
        moodEntries: moodEntries.map(entry => ({
          id: entry._id,
          score: entry.score,
          emoji: entry.emoji,
          note: entry.note,
          sentiment: entry.sentiment,
          activities: entry.activities,
          tags: entry.tags,
          location: entry.location,
          weather: entry.weather,
          isPublic: entry.isPublic,
          createdAt: entry.createdAt,
          description: entry.getMoodDescription()
        })),
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages: Math.ceil(total / parseInt(limit)),
          hasNext: parseInt(page) * parseInt(limit) < total,
          hasPrev: parseInt(page) > 1
        }
      }
    });
  } catch (error) {
    console.error('Get mood entries error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching mood entries'
    });
  }
});

// @route   GET /api/mood/:id
// @desc    Get specific mood entry
// @access  Private
router.get('/:id', [authenticateToken, checkOwnership(Mood)], async (req, res) => {
  try {
    const moodEntry = req.resource;

    res.json({
      success: true,
      data: {
        moodEntry: {
          id: moodEntry._id,
          score: moodEntry.score,
          emoji: moodEntry.emoji,
          note: moodEntry.note,
          sentiment: moodEntry.sentiment,
          activities: moodEntry.activities,
          tags: moodEntry.tags,
          location: moodEntry.location,
          weather: moodEntry.weather,
          isPublic: moodEntry.isPublic,
          createdAt: moodEntry.createdAt,
          updatedAt: moodEntry.updatedAt,
          description: moodEntry.getMoodDescription()
        }
      }
    });
  } catch (error) {
    console.error('Get mood entry error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching mood entry'
    });
  }
});

// @route   PUT /api/mood/:id
// @desc    Update mood entry
// @access  Private
router.put('/:id', [authenticateToken, checkOwnership(Mood), ...validateMoodEntry], async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const {
      score,
      note,
      activities,
      tags,
      location,
      weather,
      isPublic
    } = req.body;

    const moodEntry = req.resource;

    // Update fields
    if (score !== undefined) moodEntry.score = score;
    if (note !== undefined) moodEntry.note = note;
    if (activities !== undefined) moodEntry.activities = activities;
    if (tags !== undefined) moodEntry.tags = tags;
    if (location !== undefined) moodEntry.location = location;
    if (weather !== undefined) moodEntry.weather = weather;
    if (isPublic !== undefined) moodEntry.isPublic = isPublic;

    await moodEntry.save();

    // Update user stats
    const stats = await Mood.getUserStats(req.user._id, 30);
    if (stats.averageScore > 0) {
      await req.user.updateStats('averageMood', Math.round(stats.averageScore * 10) / 10);
    }

    res.json({
      success: true,
      message: 'Mood entry updated successfully',
      data: {
        moodEntry: {
          id: moodEntry._id,
          score: moodEntry.score,
          emoji: moodEntry.emoji,
          note: moodEntry.note,
          sentiment: moodEntry.sentiment,
          activities: moodEntry.activities,
          tags: moodEntry.tags,
          location: moodEntry.location,
          weather: moodEntry.weather,
          isPublic: moodEntry.isPublic,
          createdAt: moodEntry.createdAt,
          updatedAt: moodEntry.updatedAt,
          description: moodEntry.getMoodDescription()
        }
      }
    });
  } catch (error) {
    console.error('Update mood entry error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating mood entry'
    });
  }
});

// @route   DELETE /api/mood/:id
// @desc    Delete mood entry
// @access  Private
router.delete('/:id', [authenticateToken, checkOwnership(Mood)], async (req, res) => {
  try {
    const moodEntry = req.resource;
    await moodEntry.deleteOne();

    // Update user stats
    await req.user.updateStats('mood', -1);

    // Recalculate average mood
    const stats = await Mood.getUserStats(req.user._id, 30);
    if (stats.averageScore > 0) {
      await req.user.updateStats('averageMood', Math.round(stats.averageScore * 10) / 10);
    } else {
      await req.user.updateStats('averageMood', 0);
    }

    // Update streak
    const currentStreak = await Mood.getCurrentStreak(req.user._id);
    await req.user.updateStats('streak', currentStreak);

    res.json({
      success: true,
      message: 'Mood entry deleted successfully'
    });
  } catch (error) {
    console.error('Delete mood entry error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting mood entry'
    });
  }
});

// @route   GET /api/mood/stats
// @desc    Get mood statistics
// @access  Private
router.get('/stats', authenticateToken, async (req, res) => {
  try {
    const { days = 30 } = req.query;
    const userId = req.user._id;

    const [stats, trends, currentStreak] = await Promise.all([
      Mood.getUserStats(userId, parseInt(days)),
      Mood.getMoodTrends(userId, 7),
      Mood.getCurrentStreak(userId)
    ]);

    res.json({
      success: true,
      data: {
        stats,
        trends,
        currentStreak,
        period: `${days} days`
      }
    });
  } catch (error) {
    console.error('Get mood stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching mood statistics'
    });
  }
});

// @route   GET /api/mood/today
// @desc    Get today's mood entry
// @access  Private
router.get('/today', authenticateToken, async (req, res) => {
  try {
    const userId = req.user._id;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const moodEntry = await Mood.findOne({
      user: userId,
      createdAt: {
        $gte: today,
        $lt: tomorrow
      }
    }).select('-__v');

    res.json({
      success: true,
      data: {
        moodEntry: moodEntry ? {
          id: moodEntry._id,
          score: moodEntry.score,
          emoji: moodEntry.emoji,
          note: moodEntry.note,
          sentiment: moodEntry.sentiment,
          activities: moodEntry.activities,
          tags: moodEntry.tags,
          location: moodEntry.location,
          weather: moodEntry.weather,
          isPublic: moodEntry.isPublic,
          createdAt: moodEntry.createdAt,
          description: moodEntry.getMoodDescription()
        } : null
      }
    });
  } catch (error) {
    console.error('Get today mood error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching today\'s mood entry'
    });
  }
});

module.exports = router; 