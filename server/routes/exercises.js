const express = require('express');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Meditation videos and content
const meditationContent = [
  {
    id: 'breathing-basics',
    title: 'Basic Breathing Exercise',
    description: 'A simple 4-7-8 breathing technique to help you relax and reduce stress.',
    type: 'breathing',
    duration: '5 minutes',
    difficulty: 'beginner',
    videoUrl: 'https://www.youtube.com/embed/example1',
    instructions: [
      'Find a comfortable seated position',
      'Close your eyes gently',
      'Inhale through your nose for 4 counts',
      'Hold your breath for 7 counts',
      'Exhale through your mouth for 8 counts',
      'Repeat for 5 minutes'
    ],
    benefits: ['Reduces stress', 'Improves focus', 'Promotes relaxation']
  },
  {
    id: 'body-scan',
    title: 'Progressive Muscle Relaxation',
    description: 'Systematically tense and relax different muscle groups to release tension.',
    type: 'meditation',
    duration: '10 minutes',
    difficulty: 'beginner',
    videoUrl: 'https://www.youtube.com/embed/example2',
    instructions: [
      'Lie down in a comfortable position',
      'Start with your toes and work up to your head',
      'Tense each muscle group for 5 seconds',
      'Release and feel the relaxation',
      'Move to the next muscle group'
    ],
    benefits: ['Reduces muscle tension', 'Improves sleep', 'Relieves anxiety']
  },
  {
    id: 'mindfulness-walk',
    title: 'Mindful Walking',
    description: 'Practice mindfulness while walking to connect with your surroundings.',
    type: 'mindfulness',
    duration: '15 minutes',
    difficulty: 'intermediate',
    videoUrl: 'https://www.youtube.com/embed/example3',
    instructions: [
      'Find a quiet outdoor space',
      'Walk slowly and deliberately',
      'Focus on each step and your breath',
      'Notice the sights, sounds, and sensations',
      'Stay present in the moment'
    ],
    benefits: ['Improves mood', 'Reduces stress', 'Increases awareness']
  },
  {
    id: 'loving-kindness',
    title: 'Loving-Kindness Meditation',
    description: 'Cultivate compassion and positive feelings toward yourself and others.',
    type: 'meditation',
    duration: '12 minutes',
    difficulty: 'intermediate',
    videoUrl: 'https://www.youtube.com/embed/example4',
    instructions: [
      'Sit comfortably and close your eyes',
      'Start by directing love to yourself',
      'Then extend to loved ones',
      'Continue to acquaintances and strangers',
      'Finally, include all beings'
    ],
    benefits: ['Increases compassion', 'Reduces negative emotions', 'Improves relationships']
  },
  {
    id: 'gratitude-practice',
    title: 'Gratitude Meditation',
    description: 'Focus on things you are grateful for to boost positive emotions.',
    type: 'meditation',
    duration: '8 minutes',
    difficulty: 'beginner',
    videoUrl: 'https://www.youtube.com/embed/example5',
    instructions: [
      'Find a quiet, comfortable space',
      'Think of three things you are grateful for',
      'Feel the positive emotions associated with each',
      'Express gratitude silently or aloud',
      'End with a moment of appreciation'
    ],
    benefits: ['Increases happiness', 'Reduces depression', 'Improves sleep']
  }
];

// Calming quotes and affirmations
const quotes = [
  {
    text: "Peace comes from within. Do not seek it without.",
    author: "Buddha"
  },
  {
    text: "The only way to do great work is to love what you do.",
    author: "Steve Jobs"
  },
  {
    text: "You are never too old to set another goal or to dream a new dream.",
    author: "C.S. Lewis"
  },
  {
    text: "The mind is everything. What you think you become.",
    author: "Buddha"
  },
  {
    text: "Happiness is not something ready-made. It comes from your own actions.",
    author: "Dalai Lama"
  },
  {
    text: "Every day is a new beginning. Take a deep breath and start again.",
    author: "Anonymous"
  },
  {
    text: "You are stronger than you think, braver than you believe, and more capable than you imagine.",
    author: "Anonymous"
  },
  {
    text: "The present moment is filled with joy and happiness. If you are attentive, you will see it.",
    author: "Thich Nhat Hanh"
  },
  {
    text: "Your calm mind is the ultimate weapon against your challenges.",
    author: "Bryant McGill"
  },
  {
    text: "Life is not about waiting for the storm to pass but learning to dance in the rain.",
    author: "Vivian Greene"
  }
];

// Affirmations
const affirmations = [
  "I am worthy of love, respect, and happiness.",
  "I choose to be confident and self-assured.",
  "I am capable of handling whatever comes my way.",
  "I trust in my ability to make good decisions.",
  "I am surrounded by love and support.",
  "I am becoming better and stronger every day.",
  "I have the power to create positive change in my life.",
  "I am grateful for all the good in my life.",
  "I am patient with myself and my journey.",
  "I am enough, just as I am."
];

// @route   GET /api/exercises
// @desc    Get all mindfulness exercises
// @access  Private
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { type, difficulty, duration } = req.query;

    let filteredContent = [...meditationContent];

    // Filter by type
    if (type && type !== 'all') {
      filteredContent = filteredContent.filter(exercise => exercise.type === type);
    }

    // Filter by difficulty
    if (difficulty && difficulty !== 'all') {
      filteredContent = filteredContent.filter(exercise => exercise.difficulty === difficulty);
    }

    // Filter by duration
    if (duration && duration !== 'all') {
      filteredContent = filteredContent.filter(exercise => {
        const exerciseDuration = parseInt(exercise.duration);
        const requestedDuration = parseInt(duration);
        return exerciseDuration <= requestedDuration;
      });
    }

    res.json({
      success: true,
      data: {
        exercises: filteredContent,
        total: filteredContent.length
      }
    });
  } catch (error) {
    console.error('Get exercises error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching exercises'
    });
  }
});

// @route   GET /api/exercises/:id
// @desc    Get specific exercise
// @access  Private
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const exercise = meditationContent.find(ex => ex.id === id);

    if (!exercise) {
      return res.status(404).json({
        success: false,
        message: 'Exercise not found'
      });
    }

    res.json({
      success: true,
      data: {
        exercise
      }
    });
  } catch (error) {
    console.error('Get exercise error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching exercise'
    });
  }
});

// @route   GET /api/exercises/breathing/guide
// @desc    Get breathing exercise guide
// @access  Private
router.get('/breathing/guide', authenticateToken, async (req, res) => {
  try {
    const breathingTechniques = [
      {
        name: '4-7-8 Breathing',
        description: 'A natural tranquilizer for the nervous system',
        steps: [
          'Sit or lie in a comfortable position',
          'Place the tip of your tongue against the roof of your mouth',
          'Exhale completely through your mouth',
          'Close your mouth and inhale quietly through your nose for 4 counts',
          'Hold your breath for 7 counts',
          'Exhale completely through your mouth for 8 counts',
          'Repeat the cycle 4 times'
        ],
        benefits: ['Reduces anxiety', 'Helps with sleep', 'Controls cravings']
      },
      {
        name: 'Box Breathing',
        description: 'A simple technique used by Navy SEALs to stay calm and focused',
        steps: [
          'Sit in a comfortable position',
          'Inhale slowly through your nose for 4 counts',
          'Hold your breath for 4 counts',
          'Exhale slowly through your mouth for 4 counts',
          'Hold your breath for 4 counts',
          'Repeat for 5-10 minutes'
        ],
        benefits: ['Improves concentration', 'Reduces stress', 'Increases energy']
      },
      {
        name: 'Diaphragmatic Breathing',
        description: 'Deep breathing that engages the diaphragm',
        steps: [
          'Lie on your back with knees bent',
          'Place one hand on your chest and one on your belly',
          'Breathe in deeply through your nose',
          'Feel your belly rise while your chest stays still',
          'Exhale slowly through pursed lips',
          'Repeat for 5-10 minutes'
        ],
        benefits: ['Reduces blood pressure', 'Improves lung function', 'Relieves stress']
      }
    ];

    res.json({
      success: true,
      data: {
        techniques: breathingTechniques
      }
    });
  } catch (error) {
    console.error('Get breathing guide error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching breathing guide'
    });
  }
});

// @route   GET /api/exercises/quotes
// @desc    Get calming quotes
// @access  Private
router.get('/quotes', authenticateToken, async (req, res) => {
  try {
    const { count = 1 } = req.query;
    const numQuotes = Math.min(parseInt(count), quotes.length);

    // Get random quotes
    const selectedQuotes = [];
    const shuffled = [...quotes].sort(() => 0.5 - Math.random());
    
    for (let i = 0; i < numQuotes; i++) {
      selectedQuotes.push(shuffled[i]);
    }

    res.json({
      success: true,
      data: {
        quotes: selectedQuotes,
        total: quotes.length
      }
    });
  } catch (error) {
    console.error('Get quotes error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching quotes'
    });
  }
});

// @route   GET /api/exercises/affirmations
// @desc    Get positive affirmations
// @access  Private
router.get('/affirmations', authenticateToken, async (req, res) => {
  try {
    const { count = 1 } = req.query;
    const numAffirmations = Math.min(parseInt(count), affirmations.length);

    // Get random affirmations
    const selectedAffirmations = [];
    const shuffled = [...affirmations].sort(() => 0.5 - Math.random());
    
    for (let i = 0; i < numAffirmations; i++) {
      selectedAffirmations.push(shuffled[i]);
    }

    res.json({
      success: true,
      data: {
        affirmations: selectedAffirmations,
        total: affirmations.length
      }
    });
  } catch (error) {
    console.error('Get affirmations error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching affirmations'
    });
  }
});

// @route   GET /api/exercises/categories
// @desc    Get exercise categories
// @access  Private
router.get('/categories', authenticateToken, async (req, res) => {
  try {
    const categories = [
      {
        id: 'breathing',
        name: 'Breathing Exercises',
        description: 'Techniques to help you breathe more effectively and reduce stress',
        count: meditationContent.filter(ex => ex.type === 'breathing').length,
        icon: '🫁'
      },
      {
        id: 'meditation',
        name: 'Meditation',
        description: 'Guided meditations for mindfulness and relaxation',
        count: meditationContent.filter(ex => ex.type === 'meditation').length,
        icon: '🧘'
      },
      {
        id: 'mindfulness',
        name: 'Mindfulness',
        description: 'Activities to help you stay present and aware',
        count: meditationContent.filter(ex => ex.type === 'mindfulness').length,
        icon: '🌱'
      }
    ];

    res.json({
      success: true,
      data: {
        categories
      }
    });
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching categories'
    });
  }
});

// @route   GET /api/exercises/recommended
// @desc    Get recommended exercises based on user mood
// @access  Private
router.get('/recommended', authenticateToken, async (req, res) => {
  try {
    const { mood } = req.query;

    let recommended = [];

    if (mood <= 2) {
      // Low mood - recommend calming exercises
      recommended = meditationContent.filter(ex => 
        ex.type === 'breathing' || 
        ex.title.toLowerCase().includes('relaxation') ||
        ex.title.toLowerCase().includes('gratitude')
      );
    } else if (mood >= 4) {
      // High mood - recommend energizing exercises
      recommended = meditationContent.filter(ex => 
        ex.type === 'mindfulness' ||
        ex.title.toLowerCase().includes('walking')
      );
    } else {
      // Neutral mood - recommend balanced exercises
      recommended = meditationContent.filter(ex => 
        ex.difficulty === 'beginner' ||
        ex.duration.includes('5') ||
        ex.duration.includes('8')
      );
    }

    // Limit to 3 recommendations
    recommended = recommended.slice(0, 3);

    res.json({
      success: true,
      data: {
        recommended,
        mood: mood || 'neutral'
      }
    });
  } catch (error) {
    console.error('Get recommended exercises error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching recommended exercises'
    });
  }
});

module.exports = router; 