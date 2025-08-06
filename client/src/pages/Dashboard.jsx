import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { dashboardService } from '../services/dashboardService';
import { LoadingSpinner } from '../components/UI/LoadingSpinner';
import { 
  TrendingUp, 
  BookOpen, 
  MessageCircle, 
  Calendar,
  Target,
  Award,
  Activity,
  BarChart3,
  Heart,
  Smile
} from 'lucide-react';

const Dashboard = () => {
  const { user } = useAuth();
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        const data = await dashboardService.getDashboardData();
        setDashboardData(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  if (loading) return <LoadingSpinner />;
  if (error) return <div className="text-red-500 text-center p-4">{error}</div>;

  const stats = dashboardData?.stats || {};
  const recentMoods = dashboardData?.recentMoods || [];
  const recentJournalEntries = dashboardData?.recentJournalEntries || [];
  const recentChatMessages = dashboardData?.recentChatMessages || [];

  const getMoodEmoji = (score) => {
    const emojis = ['😞', '😐', '🙂', '😄', '😍'];
    return emojis[Math.min(score - 1, 4)] || '😐';
  };

  const getMoodColor = (score) => {
    const colors = ['text-red-500', 'text-yellow-500', 'text-blue-500', 'text-green-500', 'text-purple-500'];
    return colors[Math.min(score - 1, 4)] || 'text-gray-500';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 dark:from-gray-900 dark:to-gray-800 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Welcome back, {user?.name}! 👋
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Here's your mental health journey overview
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Current Streak</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.currentStreak || 0} days</p>
              </div>
              <div className="p-3 bg-blue-100 dark:bg-blue-900 rounded-full">
                <Target className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Average Mood</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {stats.averageMood ? stats.averageMood.toFixed(1) : 'N/A'}
                </p>
              </div>
              <div className="p-3 bg-green-100 dark:bg-green-900 rounded-full">
                <Smile className="h-6 w-6 text-green-600 dark:text-green-400" />
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Journal Entries</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.totalJournalEntries || 0}</p>
              </div>
              <div className="p-3 bg-purple-100 dark:bg-purple-900 rounded-full">
                <BookOpen className="h-6 w-6 text-purple-600 dark:text-purple-400" />
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Chat Messages</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.totalChatMessages || 0}</p>
              </div>
              <div className="p-3 bg-orange-100 dark:bg-orange-900 rounded-full">
                <MessageCircle className="h-6 w-6 text-orange-600 dark:text-orange-400" />
              </div>
            </div>
          </div>
        </div>

        {/* Charts and Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Mood Trends */}
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Mood Trends</h3>
              <TrendingUp className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            </div>
            
            {recentMoods.length > 0 ? (
              <div className="space-y-4">
                {recentMoods.slice(0, 7).map((mood, index) => (
                  <div key={mood._id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <span className="text-2xl">{getMoodEmoji(mood.score)}</span>
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">
                          {new Date(mood.date).toLocaleDateString()}
                        </p>
                        {mood.note && (
                          <p className="text-sm text-gray-600 dark:text-gray-400">{mood.note}</p>
                        )}
                      </div>
                    </div>
                    <span className={`font-semibold ${getMoodColor(mood.score)}`}>
                      {mood.score}/5
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Heart className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500 dark:text-gray-400">No mood entries yet</p>
                <p className="text-sm text-gray-400 dark:text-gray-500">Start tracking your mood to see trends</p>
              </div>
            )}
          </div>

          {/* Recent Journal Entries */}
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Recent Journal Entries</h3>
              <BookOpen className="h-5 w-5 text-purple-600 dark:text-purple-400" />
            </div>
            
            {recentJournalEntries.length > 0 ? (
              <div className="space-y-4">
                {recentJournalEntries.slice(0, 5).map((entry) => (
                  <div key={entry._id} className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <p className="font-medium text-gray-900 dark:text-white">
                        {new Date(entry.createdAt).toLocaleDateString()}
                      </p>
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        {entry.content.length > 100 ? 'Long entry' : 'Short entry'}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-3">
                      {entry.content}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <BookOpen className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500 dark:text-gray-400">No journal entries yet</p>
                <p className="text-sm text-gray-400 dark:text-gray-500">Start writing to see your entries here</p>
              </div>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mt-8 bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Quick Actions</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <button className="flex flex-col items-center p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors">
              <MessageCircle className="h-6 w-6 text-blue-600 dark:text-blue-400 mb-2" />
              <span className="text-sm font-medium text-gray-900 dark:text-white">Chat with AI</span>
            </button>
            <button className="flex flex-col items-center p-4 bg-green-50 dark:bg-green-900/20 rounded-lg hover:bg-green-100 dark:hover:bg-green-900/30 transition-colors">
              <Smile className="h-6 w-6 text-green-600 dark:text-green-400 mb-2" />
              <span className="text-sm font-medium text-gray-900 dark:text-white">Track Mood</span>
            </button>
            <button className="flex flex-col items-center p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg hover:bg-purple-100 dark:hover:bg-purple-900/30 transition-colors">
              <BookOpen className="h-6 w-6 text-purple-600 dark:text-purple-400 mb-2" />
              <span className="text-sm font-medium text-gray-900 dark:text-white">Write Journal</span>
            </button>
            <button className="flex flex-col items-center p-4 bg-orange-50 dark:bg-orange-900/20 rounded-lg hover:bg-orange-100 dark:hover:bg-orange-900/30 transition-colors">
              <Activity className="h-6 w-6 text-orange-600 dark:text-orange-400 mb-2" />
              <span className="text-sm font-medium text-gray-900 dark:text-white">Exercises</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard; 