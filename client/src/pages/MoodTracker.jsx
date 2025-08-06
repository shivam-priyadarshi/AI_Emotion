import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { moodService } from '../services/moodService';
import { LoadingSpinner } from '../components/UI/LoadingSpinner';
import { 
  Heart, 
  Calendar, 
  TrendingUp, 
  BarChart3, 
  Plus,
  Edit,
  Trash2,
  Smile,
  Meh,
  Frown,
  Activity,
  Target,
  Award
} from 'lucide-react';

const MoodTracker = () => {
  const { user } = useAuth();
  const [moods, setMoods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editingMood, setEditingMood] = useState(null);
  
  // Form state
  const [moodScore, setMoodScore] = useState(3);
  const [moodNote, setMoodNote] = useState('');
  const [moodDate, setMoodDate] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    loadMoods();
  }, []);

  const loadMoods = async () => {
    try {
      setLoading(true);
      const data = await moodService.getMoods();
      setMoods(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    try {
      setSubmitting(true);
      setError(null);

      const moodData = {
        score: moodScore,
        note: moodNote.trim(),
        date: moodDate
      };

      if (editingMood) {
        await moodService.updateMood(editingMood._id, moodData);
      } else {
        await moodService.addMood(moodData);
      }

      // Reset form
      setMoodScore(3);
      setMoodNote('');
      setMoodDate(new Date().toISOString().split('T')[0]);
      setEditingMood(null);
      setShowForm(false);

      // Reload moods
      await loadMoods();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (mood) => {
    setEditingMood(mood);
    setMoodScore(mood.score);
    setMoodNote(mood.note || '');
    setMoodDate(mood.date);
    setShowForm(true);
  };

  const handleDelete = async (moodId) => {
    if (!window.confirm('Are you sure you want to delete this mood entry?')) return;

    try {
      await moodService.deleteMood(moodId);
      await loadMoods();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingMood(null);
    setMoodScore(3);
    setMoodNote('');
    setMoodDate(new Date().toISOString().split('T')[0]);
  };

  const getMoodEmoji = (score) => {
    const emojis = ['😞', '😐', '🙂', '😄', '😍'];
    return emojis[Math.min(score - 1, 4)] || '😐';
  };

  const getMoodLabel = (score) => {
    const labels = ['Very Bad', 'Bad', 'Okay', 'Good', 'Excellent'];
    return labels[Math.min(score - 1, 4)] || 'Okay';
  };

  const getMoodColor = (score) => {
    const colors = ['text-red-500', 'text-yellow-500', 'text-blue-500', 'text-green-500', 'text-purple-500'];
    return colors[Math.min(score - 1, 4)] || 'text-gray-500';
  };

  const getMoodBgColor = (score) => {
    const colors = ['bg-red-50', 'bg-yellow-50', 'bg-blue-50', 'bg-green-50', 'bg-purple-50'];
    return colors[Math.min(score - 1, 4)] || 'bg-gray-50';
  };

  const getMoodBgColorDark = (score) => {
    const colors = ['bg-red-900/20', 'bg-yellow-900/20', 'bg-blue-900/20', 'bg-green-900/20', 'bg-purple-900/20'];
    return colors[Math.min(score - 1, 4)] || 'bg-gray-900/20';
  };

  const calculateStats = () => {
    if (moods.length === 0) return {};

    const scores = moods.map(m => m.score);
    const average = scores.reduce((a, b) => a + b, 0) / scores.length;
    
    // Calculate streak
    let currentStreak = 0;
    let longestStreak = 0;
    let tempStreak = 0;
    
    const sortedMoods = [...moods].sort((a, b) => new Date(b.date) - new Date(a.date));
    
    for (let i = 0; i < sortedMoods.length; i++) {
      if (i === 0 || isConsecutiveDay(sortedMoods[i-1].date, sortedMoods[i].date)) {
        tempStreak++;
        if (i === 0) currentStreak = tempStreak;
      } else {
        longestStreak = Math.max(longestStreak, tempStreak);
        tempStreak = 1;
      }
    }
    longestStreak = Math.max(longestStreak, tempStreak);

    return {
      average,
      currentStreak,
      longestStreak,
      totalEntries: moods.length,
      recentMoods: moods.slice(0, 7)
    };
  };

  const isConsecutiveDay = (date1, date2) => {
    const d1 = new Date(date1);
    const d2 = new Date(date2);
    const diffTime = Math.abs(d2 - d1);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays === 1;
  };

  if (loading) return <LoadingSpinner />;

  const stats = calculateStats();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 dark:from-gray-900 dark:to-gray-800 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                Mood Tracker
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                Track your daily mood and emotional well-being
              </p>
            </div>
            <button
              onClick={() => setShowForm(true)}
              className="flex items-center space-x-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition-colors"
            >
              <Plus className="h-5 w-5" />
              <span>Add Mood</span>
            </button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Average Mood</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {stats.average ? stats.average.toFixed(1) : 'N/A'}
                </p>
              </div>
              <div className="p-3 bg-blue-100 dark:bg-blue-900 rounded-full">
                <TrendingUp className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Current Streak</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {stats.currentStreak || 0} days
                </p>
              </div>
              <div className="p-3 bg-green-100 dark:bg-green-900 rounded-full">
                <Target className="h-6 w-6 text-green-600 dark:text-green-400" />
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Longest Streak</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {stats.longestStreak || 0} days
                </p>
              </div>
              <div className="p-3 bg-purple-100 dark:bg-purple-900 rounded-full">
                <Award className="h-6 w-6 text-purple-600 dark:text-purple-400" />
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Entries</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {stats.totalEntries || 0}
                </p>
              </div>
              <div className="p-3 bg-orange-100 dark:bg-orange-900 rounded-full">
                <Activity className="h-6 w-6 text-orange-600 dark:text-orange-400" />
              </div>
            </div>
          </div>
        </div>

        {/* Mood Form */}
        {showForm && (
          <div className="mb-8 bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                {editingMood ? 'Edit Mood Entry' : 'Add New Mood Entry'}
              </h3>
              <button
                onClick={handleCancel}
                className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Date */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Date
                </label>
                <input
                  type="date"
                  value={moodDate}
                  onChange={(e) => setMoodDate(e.target.value)}
                  className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  required
                />
              </div>

              {/* Mood Score */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-4">
                  How are you feeling today?
                </label>
                <div className="space-y-4">
                  <div className="flex justify-center space-x-4">
                    {[1, 2, 3, 4, 5].map((score) => (
                      <button
                        key={score}
                        type="button"
                        onClick={() => setMoodScore(score)}
                        className={`flex flex-col items-center p-4 rounded-xl transition-all ${
                          moodScore === score
                            ? 'bg-blue-100 dark:bg-blue-900 border-2 border-blue-500'
                            : 'bg-gray-50 dark:bg-gray-700 hover:bg-gray-100 dark:hover:bg-gray-600'
                        }`}
                      >
                        <span className="text-3xl mb-2">{getMoodEmoji(score)}</span>
                        <span className={`text-sm font-medium ${getMoodColor(score)}`}>
                          {getMoodLabel(score)}
                        </span>
                      </button>
                    ))}
                  </div>
                  <div className="text-center">
                    <span className="text-lg font-semibold text-gray-900 dark:text-white">
                      {getMoodLabel(moodScore)} ({moodScore}/5)
                    </span>
                  </div>
                </div>
              </div>

              {/* Note */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Additional Notes (Optional)
                </label>
                <textarea
                  value={moodNote}
                  onChange={(e) => setMoodNote(e.target.value)}
                  placeholder="How was your day? What made you feel this way?"
                  className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  rows="3"
                />
              </div>

              {/* Submit Button */}
              <div className="flex justify-end space-x-4">
                <button
                  type="button"
                  onClick={handleCancel}
                  className="px-6 py-3 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
                >
                  {submitting ? 'Saving...' : editingMood ? 'Update Entry' : 'Save Entry'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 bg-red-100 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
            <p className="text-red-700 dark:text-red-400">{error}</p>
          </div>
        )}

        {/* Mood History */}
        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Mood History</h3>
            <Calendar className="h-5 w-5 text-gray-500 dark:text-gray-400" />
          </div>

          {moods.length > 0 ? (
            <div className="space-y-4">
              {moods.map((mood) => (
                <div
                  key={mood._id}
                  className={`p-4 rounded-xl border ${
                    getMoodBgColor(mood.score) + ' dark:' + getMoodBgColorDark(mood.score)
                  } border-gray-200 dark:border-gray-700`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <span className="text-3xl">{getMoodEmoji(mood.score)}</span>
                      <div>
                        <div className="flex items-center space-x-2">
                          <h4 className="font-semibold text-gray-900 dark:text-white">
                            {getMoodLabel(mood.score)}
                          </h4>
                          <span className={`text-sm font-medium ${getMoodColor(mood.score)}`}>
                            ({mood.score}/5)
                          </span>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          {new Date(mood.date).toLocaleDateString()}
                        </p>
                        {mood.note && (
                          <p className="text-sm text-gray-700 dark:text-gray-300 mt-1">
                            {mood.note}
                          </p>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => handleEdit(mood)}
                        className="p-2 text-gray-500 hover:text-blue-600 dark:text-gray-400 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
                        title="Edit"
                      >
                        <Edit className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(mood._id)}
                        className="p-2 text-gray-500 hover:text-red-600 dark:text-gray-400 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <Heart className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500 dark:text-gray-400 mb-2">No mood entries yet</p>
              <p className="text-sm text-gray-400 dark:text-gray-500">
                Start tracking your mood to see your emotional journey
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MoodTracker; 