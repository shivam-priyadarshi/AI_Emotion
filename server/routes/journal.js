const express = require('express');
const { body, validationResult } = require('express-validator');
const OpenAI = require('openai');
const Journal = require('../models/Journal');
const { authenticateToken, checkOwnership } = require('../middleware/auth');

const router = express.Router();

// Initialize OpenAI
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Validation middleware
const validateJournalEntry = [
  body('title')
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Title must be between 1 and 100 characters'),
  body('content')
    .trim()
    .isLength({ min: 1, max: 10000 })
    .withMessage('Content must be between 1 and 10,000 characters'),
  body('mood')
    .optional()
    .isInt({ min: 1, max: 5 })
    .withMessage('Mood must be an integer between 1 and 5'),
  body('tags')
    .optional()
    .isArray()
    .withMessage('Tags must be an array'),
  body('tags.*')
    .optional()
    .trim()
    .isLength({ min: 1, max: 20 })
    .withMessage('Each tag must be between 1 and 20 characters'),
  body('isPublic')
    .optional()
    .isBoolean()
    .withMessage('isPublic must be a boolean value'),
  body('isFavorite')
    .optional()
    .isBoolean()
    .withMessage('isFavorite must be a boolean value')
];

// @route   POST /api/journal
// @desc    Create a new journal entry
// @access  Private
router.post('/', [authenticateToken, ...validateJournalEntry], async (req, res) => {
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
      title,
      content,
      mood,
      tags,
      isPublic,
      isFavorite
    } = req.body;

    const userId = req.user._id;

    // Create new journal entry
    const journalEntry = new Journal({
      user: userId,
      title,
      content,
      mood,
      tags: tags || [],
      isPublic: isPublic || false,
      isFavorite: isFavorite || false
    });

    await journalEntry.save();

    // Analyze sentiment
    await journalEntry.analyzeSentiment();

    // Update user stats
    await req.user.updateStats('journal');

    res.status(201).json({
      success: true,
      message: 'Journal entry created successfully',
      data: {
        journalEntry: {
          id: journalEntry._id,
          title: journalEntry.title,
          content: journalEntry.content,
          summary: journalEntry.summary,
          mood: journalEntry.mood,
          tags: journalEntry.tags,
          isPublic: journalEntry.isPublic,
          isFavorite: journalEntry.isFavorite,
          wordCount: journalEntry.wordCount,
          readingTime: journalEntry.readingTime,
          sentiment: journalEntry.sentiment,
          createdAt: journalEntry.createdAt
        }
      }
    });
  } catch (error) {
    console.error('Create journal entry error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating journal entry'
    });
  }
});

// @route   GET /api/journal
// @desc    Get user's journal entries
// @access  Private
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { page = 1, limit = 10, search, sentiment, isFavorite, sortBy = 'createdAt', sortOrder = -1 } = req.query;
    const userId = req.user._id;

    let query = { user: userId };

    // Filter by sentiment
    if (sentiment && ['positive', 'neutral', 'negative'].includes(sentiment)) {
      query.sentiment = sentiment;
    }

    // Filter by favorite
    if (isFavorite !== undefined) {
      query.isFavorite = isFavorite === 'true';
    }

    let journalEntries;
    let total;

    // Handle search
    if (search && search.trim().length > 0) {
      const searchResults = await Journal.searchJournals(userId, search.trim(), {
        page: parseInt(page),
        limit: parseInt(limit),
        sortBy,
        sortOrder: parseInt(sortOrder)
      });
      journalEntries = searchResults.journals;
      total = searchResults.total;
    } else {
      const skip = (parseInt(page) - 1) * parseInt(limit);
      const sort = {};
      sort[sortBy] = parseInt(sortOrder);

      [journalEntries, total] = await Promise.all([
        Journal.find(query)
          .sort(sort)
          .skip(skip)
          .limit(parseInt(limit))
          .select('-__v'),
        Journal.countDocuments(query)
      ]);
    }

    res.json({
      success: true,
      data: {
        journalEntries: journalEntries.map(entry => ({
          id: entry._id,
          title: entry.title,
          content: entry.content,
          summary: entry.summary,
          mood: entry.mood,
          tags: entry.tags,
          isPublic: entry.isPublic,
          isFavorite: entry.isFavorite,
          wordCount: entry.wordCount,
          readingTime: entry.readingTime,
          sentiment: entry.sentiment,
          createdAt: entry.createdAt,
          updatedAt: entry.updatedAt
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
    console.error('Get journal entries error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching journal entries'
    });
  }
});

// @route   GET /api/journal/:id
// @desc    Get specific journal entry
// @access  Private
router.get('/:id', [authenticateToken, checkOwnership(Journal)], async (req, res) => {
  try {
    const journalEntry = req.resource;

    res.json({
      success: true,
      data: {
        journalEntry: {
          id: journalEntry._id,
          title: journalEntry.title,
          content: journalEntry.content,
          summary: journalEntry.summary,
          mood: journalEntry.mood,
          tags: journalEntry.tags,
          isPublic: journalEntry.isPublic,
          isFavorite: journalEntry.isFavorite,
          wordCount: journalEntry.wordCount,
          readingTime: journalEntry.readingTime,
          sentiment: journalEntry.sentiment,
          aiGenerated: journalEntry.aiGenerated,
          createdAt: journalEntry.createdAt,
          updatedAt: journalEntry.updatedAt
        }
      }
    });
  } catch (error) {
    console.error('Get journal entry error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching journal entry'
    });
  }
});

// @route   PUT /api/journal/:id
// @desc    Update journal entry
// @access  Private
router.put('/:id', [authenticateToken, checkOwnership(Journal), ...validateJournalEntry], async (req, res) => {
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
      title,
      content,
      mood,
      tags,
      isPublic,
      isFavorite
    } = req.body;

    const journalEntry = req.resource;

    // Update fields
    if (title !== undefined) journalEntry.title = title;
    if (content !== undefined) journalEntry.content = content;
    if (mood !== undefined) journalEntry.mood = mood;
    if (tags !== undefined) journalEntry.tags = tags;
    if (isPublic !== undefined) journalEntry.isPublic = isPublic;
    if (isFavorite !== undefined) journalEntry.isFavorite = isFavorite;

    await journalEntry.save();

    // Re-analyze sentiment if content changed
    if (content !== undefined) {
      await journalEntry.analyzeSentiment();
    }

    res.json({
      success: true,
      message: 'Journal entry updated successfully',
      data: {
        journalEntry: {
          id: journalEntry._id,
          title: journalEntry.title,
          content: journalEntry.content,
          summary: journalEntry.summary,
          mood: journalEntry.mood,
          tags: journalEntry.tags,
          isPublic: journalEntry.isPublic,
          isFavorite: journalEntry.isFavorite,
          wordCount: journalEntry.wordCount,
          readingTime: journalEntry.readingTime,
          sentiment: journalEntry.sentiment,
          aiGenerated: journalEntry.aiGenerated,
          createdAt: journalEntry.createdAt,
          updatedAt: journalEntry.updatedAt
        }
      }
    });
  } catch (error) {
    console.error('Update journal entry error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating journal entry'
    });
  }
});

// @route   DELETE /api/journal/:id
// @desc    Delete journal entry
// @access  Private
router.delete('/:id', [authenticateToken, checkOwnership(Journal)], async (req, res) => {
  try {
    const journalEntry = req.resource;
    await journalEntry.deleteOne();

    // Update user stats
    await req.user.updateStats('journal', -1);

    res.json({
      success: true,
      message: 'Journal entry deleted successfully'
    });
  } catch (error) {
    console.error('Delete journal entry error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting journal entry'
    });
  }
});

// @route   POST /api/journal/:id/summarize
// @desc    Generate AI summary for journal entry
// @access  Private
router.post('/:id/summarize', [authenticateToken, checkOwnership(Journal)], async (req, res) => {
  try {
    const journalEntry = req.resource;

    // Check if content exists
    if (!journalEntry.content || journalEntry.content.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Journal entry must have content to generate summary'
      });
    }

    let summary;
    try {
      // Call OpenAI API for summarization
      const completion = await openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: 'You are a helpful assistant that creates concise, empathetic summaries of journal entries. Focus on the main themes, emotions, and key points. Keep summaries under 200 words and maintain a supportive tone.'
          },
          {
            role: 'user',
            content: `Please create a brief, empathetic summary of this journal entry: ${journalEntry.content}`
          }
        ],
        max_tokens: 200,
        temperature: 0.3
      });

      summary = completion.choices[0].message.content;
    } catch (openaiError) {
      console.error('OpenAI API error:', openaiError);
      // Fallback to simple summary
      const words = journalEntry.content.split(' ').slice(0, 30);
      summary = words.join(' ') + (journalEntry.content.split(' ').length > 30 ? '...' : '');
    }

    // Update journal entry with AI-generated summary
    journalEntry.summary = summary;
    journalEntry.aiGenerated.summary = true;
    await journalEntry.save();

    res.json({
      success: true,
      message: 'Summary generated successfully',
      data: {
        summary,
        aiGenerated: journalEntry.aiGenerated
      }
    });
  } catch (error) {
    console.error('Generate summary error:', error);
    res.status(500).json({
      success: false,
      message: 'Error generating summary'
    });
  }
});

// @route   POST /api/journal/:id/toggle-favorite
// @desc    Toggle favorite status of journal entry
// @access  Private
router.post('/:id/toggle-favorite', [authenticateToken, checkOwnership(Journal)], async (req, res) => {
  try {
    const journalEntry = req.resource;

    journalEntry.isFavorite = !journalEntry.isFavorite;
    await journalEntry.save();

    res.json({
      success: true,
      message: `Journal entry ${journalEntry.isFavorite ? 'added to' : 'removed from'} favorites`,
      data: {
        isFavorite: journalEntry.isFavorite
      }
    });
  } catch (error) {
    console.error('Toggle favorite error:', error);
    res.status(500).json({
      success: false,
      message: 'Error toggling favorite status'
    });
  }
});

// @route   GET /api/journal/stats
// @desc    Get journal statistics
// @access  Private
router.get('/stats', authenticateToken, async (req, res) => {
  try {
    const { days = 30 } = req.query;
    const userId = req.user._id;

    const [stats, trends, popularTags] = await Promise.all([
      Journal.getUserStats(userId, parseInt(days)),
      Journal.getJournalTrends(userId, 7),
      Journal.getPopularTags(userId, 10)
    ]);

    res.json({
      success: true,
      data: {
        stats,
        trends,
        popularTags,
        period: `${days} days`
      }
    });
  } catch (error) {
    console.error('Get journal stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching journal statistics'
    });
  }
});

// @route   GET /api/journal/search
// @desc    Search journal entries
// @access  Private
router.get('/search', authenticateToken, async (req, res) => {
  try {
    const { q, page = 1, limit = 10 } = req.query;
    const userId = req.user._id;

    if (!q || q.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Search query is required'
      });
    }

    const searchResults = await Journal.searchJournals(userId, q.trim(), {
      page: parseInt(page),
      limit: parseInt(limit)
    });

    res.json({
      success: true,
      data: searchResults
    });
  } catch (error) {
    console.error('Search journal entries error:', error);
    res.status(500).json({
      success: false,
      message: 'Error searching journal entries'
    });
  }
});

module.exports = router; 