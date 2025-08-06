const express = require('express');
const { body, validationResult } = require('express-validator');
const OpenAI = require('openai');
const Chat = require('../models/Chat');
const { authenticateToken, checkOwnership } = require('../middleware/auth');

const router = express.Router();

// Initialize OpenAI
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Mental health support system prompt
const SYSTEM_PROMPT = `You are an empathetic mental health support assistant. Your role is to provide compassionate, supportive, and helpful responses to users who may be experiencing stress, anxiety, depression, or other mental health challenges.

Guidelines for your responses:
1. Always respond with empathy and understanding
2. Provide supportive and encouraging words
3. Offer practical coping strategies when appropriate
4. Never give medical advice or diagnose conditions
5. Encourage professional help when needed
6. Use a warm, caring tone
7. Validate feelings and experiences
8. Provide breathing exercises, mindfulness tips, or grounding techniques when relevant
9. Keep responses conversational and not too clinical
10. Remember that you're here to listen and support, not to replace professional therapy

If someone is in crisis or mentions self-harm, immediately provide crisis resources and encourage them to seek immediate professional help.

Your responses should be helpful, supportive, and focused on emotional well-being.`;

// Validation middleware
const validateMessage = [
  body('message')
    .trim()
    .isLength({ min: 1, max: 1000 })
    .withMessage('Message must be between 1 and 1000 characters'),
  body('conversationId')
    .optional()
    .isMongoId()
    .withMessage('Invalid conversation ID')
];

// @route   POST /api/chat/send
// @desc    Send a message to the AI chatbot
// @access  Private
router.post('/send', [authenticateToken, ...validateMessage], async (req, res) => {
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

    const { message, conversationId } = req.body;
    const userId = req.user._id;

    let conversation;

    // Get or create conversation
    if (conversationId) {
      conversation = await Chat.findOne({ _id: conversationId, user: userId, isActive: true });
      if (!conversation) {
        return res.status(404).json({
          success: false,
          message: 'Conversation not found'
        });
      }
    } else {
      conversation = new Chat({
        user: userId,
        title: 'New Conversation'
      });
      await conversation.save();
    }

    // Add user message to conversation
    await conversation.addMessage('user', message);

    // Prepare conversation history for OpenAI
    const messages = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...conversation.messages.map(msg => ({
        role: msg.role,
        content: msg.content
      }))
    ];

    // Call OpenAI API
    let aiResponse;
    try {
      const completion = await openai.chat.completions.create({
        model: 'gpt-4',
        messages: messages,
        max_tokens: 500,
        temperature: 0.7,
        presence_penalty: 0.1,
        frequency_penalty: 0.1
      });

      aiResponse = completion.choices[0].message.content;
    } catch (openaiError) {
      console.error('OpenAI API error:', openaiError);
      aiResponse = "I'm sorry, I'm having trouble connecting right now. Please try again in a moment, or consider reaching out to a mental health professional if you need immediate support.";
    }

    // Add AI response to conversation
    await conversation.addMessage('assistant', aiResponse);

    // Update user stats
    await req.user.updateStats('chat', 2); // Count both user and AI messages

    res.json({
      success: true,
      message: 'Message sent successfully',
      data: {
        conversationId: conversation._id,
        aiResponse,
        conversation: {
          id: conversation._id,
          title: conversation.title,
          messages: conversation.messages,
          createdAt: conversation.createdAt,
          updatedAt: conversation.updatedAt
        }
      }
    });
  } catch (error) {
    console.error('Chat send error:', error);
    res.status(500).json({
      success: false,
      message: 'Error sending message'
    });
  }
});

// @route   GET /api/chat/conversations
// @desc    Get user's conversations
// @access  Private
router.get('/conversations', authenticateToken, async (req, res) => {
  try {
    const { page = 1, limit = 10, active = true } = req.query;
    const userId = req.user._id;

    const query = { user: userId };
    if (active !== undefined) {
      query.isActive = active === 'true';
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [conversations, total] = await Promise.all([
      Chat.find(query)
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .select('title messages createdAt updatedAt averageSentiment totalTokens duration')
        .populate('user', 'name'),
      Chat.countDocuments(query)
    ]);

    res.json({
      success: true,
      data: {
        conversations,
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
    console.error('Get conversations error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching conversations'
    });
  }
});

// @route   GET /api/chat/conversations/:id
// @desc    Get specific conversation
// @access  Private
router.get('/conversations/:id', [authenticateToken, checkOwnership(Chat)], async (req, res) => {
  try {
    const conversation = req.resource;

    res.json({
      success: true,
      data: {
        conversation: {
          id: conversation._id,
          title: conversation.title,
          messages: conversation.messages,
          createdAt: conversation.createdAt,
          updatedAt: conversation.updatedAt,
          averageSentiment: conversation.averageSentiment,
          totalTokens: conversation.totalTokens,
          duration: conversation.duration,
          insights: conversation.getInsights()
        }
      }
    });
  } catch (error) {
    console.error('Get conversation error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching conversation'
    });
  }
});

// @route   PUT /api/chat/conversations/:id
// @desc    Update conversation (title, tags, etc.)
// @access  Private
router.put('/conversations/:id', [
  authenticateToken,
  checkOwnership(Chat),
  body('title')
    .optional()
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Title must be between 1 and 100 characters'),
  body('tags')
    .optional()
    .isArray()
    .withMessage('Tags must be an array'),
  body('tags.*')
    .optional()
    .trim()
    .isLength({ min: 1, max: 20 })
    .withMessage('Each tag must be between 1 and 20 characters')
], async (req, res) => {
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

    const { title, tags } = req.body;
    const conversation = req.resource;

    // Update fields
    if (title) conversation.title = title;
    if (tags) conversation.tags = tags;

    await conversation.save();

    res.json({
      success: true,
      message: 'Conversation updated successfully',
      data: {
        conversation: {
          id: conversation._id,
          title: conversation.title,
          tags: conversation.tags,
          updatedAt: conversation.updatedAt
        }
      }
    });
  } catch (error) {
    console.error('Update conversation error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating conversation'
    });
  }
});

// @route   DELETE /api/chat/conversations/:id
// @desc    Delete conversation (soft delete)
// @access  Private
router.delete('/conversations/:id', [authenticateToken, checkOwnership(Chat)], async (req, res) => {
  try {
    const conversation = req.resource;

    // Soft delete by setting isActive to false
    conversation.isActive = false;
    await conversation.save();

    res.json({
      success: true,
      message: 'Conversation deleted successfully'
    });
  } catch (error) {
    console.error('Delete conversation error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting conversation'
    });
  }
});

// @route   POST /api/chat/conversations/:id/close
// @desc    Close a conversation
// @access  Private
router.post('/conversations/:id/close', [authenticateToken, checkOwnership(Chat)], async (req, res) => {
  try {
    const conversation = req.resource;

    await conversation.closeConversation();

    res.json({
      success: true,
      message: 'Conversation closed successfully'
    });
  } catch (error) {
    console.error('Close conversation error:', error);
    res.status(500).json({
      success: false,
      message: 'Error closing conversation'
    });
  }
});

// @route   GET /api/chat/search
// @desc    Search conversations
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

    const searchResults = await Chat.searchConversations(userId, q.trim(), {
      page: parseInt(page),
      limit: parseInt(limit)
    });

    res.json({
      success: true,
      data: searchResults
    });
  } catch (error) {
    console.error('Search conversations error:', error);
    res.status(500).json({
      success: false,
      message: 'Error searching conversations'
    });
  }
});

// @route   GET /api/chat/stats
// @desc    Get chat statistics
// @access  Private
router.get('/stats', authenticateToken, async (req, res) => {
  try {
    const { days = 30 } = req.query;
    const userId = req.user._id;

    const stats = await Chat.getUserStats(userId, parseInt(days));

    res.json({
      success: true,
      data: {
        stats,
        period: `${days} days`
      }
    });
  } catch (error) {
    console.error('Get chat stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching chat statistics'
    });
  }
});

module.exports = router; 