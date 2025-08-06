import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { exercisesService } from '../services/exercisesService';
import { LoadingSpinner } from '../components/UI/LoadingSpinner';
import { 
  Play, 
  Pause, 
  RotateCcw, 
  Volume2, 
  VolumeX,
  Heart,
  Sparkles,
  Moon,
  Sun,
  Wind,
  Tree,
  Waves,
  Music,
  Timer,
  BookOpen,
  Quote,
  Activity,
  Target,
  Award
} from 'lucide-react';

const Exercises = () => {
  const { user } = useAuth();
  const [exercises, setExercises] = useState([]);
  const [quotes, setQuotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Breathing exercise state
  const [breathingActive, setBreathingActive] = useState(false);
  const [breathingPhase, setBreathingPhase] = useState('inhale');
  const [breathingCount, setBreathingCount] = useState(0);
  const [breathingDuration, setBreathingDuration] = useState(4);
  
  // Meditation state
  const [currentMeditation, setCurrentMeditation] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    loadExercises();
  }, []);

  useEffect(() => {
    let interval;
    if (breathingActive) {
      interval = setInterval(() => {
        setBreathingCount(prev => {
          const newCount = prev + 1;
          const cycleLength = breathingDuration * 2;
          
          if (newCount % cycleLength === 0) {
            setBreathingPhase('inhale');
          } else if (newCount % cycleLength === breathingDuration) {
            setBreathingPhase('exhale');
          }
          
          return newCount;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [breathingActive, breathingDuration]);

  const loadExercises = async () => {
    try {
      setLoading(true);
      const data = await exercisesService.getExercises();
      setExercises(data.exercises || []);
      setQuotes(data.quotes || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const startBreathing = () => {
    setBreathingActive(true);
    setBreathingCount(0);
    setBreathingPhase('inhale');
  };

  const stopBreathing = () => {
    setBreathingActive(false);
    setBreathingCount(0);
    setBreathingPhase('inhale');
  };

  const resetBreathing = () => {
    stopBreathing();
    setBreathingDuration(4);
  };

  const startMeditation = (meditation) => {
    setCurrentMeditation(meditation);
    setIsPlaying(true);
    setCurrentTime(0);
    setDuration(meditation.duration || 300); // 5 minutes default
  };

  const stopMeditation = () => {
    setIsPlaying(false);
    setCurrentMeditation(null);
    setCurrentTime(0);
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getBreathingSize = () => {
    if (breathingPhase === 'inhale') {
      return 100 + (breathingCount % breathingDuration) * 20;
    } else {
      return 120 - (breathingCount % breathingDuration) * 20;
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 dark:from-gray-900 dark:to-gray-800 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Mindfulness Exercises
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Practice calming exercises and techniques for better mental well-being
          </p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 bg-red-100 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
            <p className="text-red-700 dark:text-red-400">{error}</p>
          </div>
        )}

        {/* Breathing Exercise */}
        <div className="mb-8 bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                Breathing Exercise
              </h2>
              <p className="text-gray-600 dark:text-gray-400">
                Practice deep breathing to reduce stress and anxiety
              </p>
            </div>
            <Wind className="h-6 w-6 text-blue-600 dark:text-blue-400" />
          </div>

          <div className="flex flex-col lg:flex-row items-center justify-between gap-8">
            {/* Breathing Animation */}
            <div className="flex-1 flex justify-center">
              <div className="relative">
                <div
                  className={`rounded-full bg-gradient-to-br from-blue-400 to-purple-500 transition-all duration-1000 ease-in-out ${
                    breathingActive ? 'animate-pulse' : ''
                  }`}
                  style={{
                    width: `${getBreathingSize()}px`,
                    height: `${getBreathingSize()}px`,
                    opacity: breathingActive ? 0.8 : 0.6
                  }}
                />
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-white font-semibold text-lg">
                    {breathingActive ? breathingPhase.toUpperCase() : 'Ready'}
                  </span>
                </div>
              </div>
            </div>

            {/* Controls */}
            <div className="flex-1 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Breathing Duration (seconds)
                </label>
                <input
                  type="range"
                  min="2"
                  max="8"
                  value={breathingDuration}
                  onChange={(e) => setBreathingDuration(parseInt(e.target.value))}
                  disabled={breathingActive}
                  className="w-full"
                />
                <div className="flex justify-between text-sm text-gray-500 dark:text-gray-400 mt-1">
                  <span>2s</span>
                  <span>{breathingDuration}s</span>
                  <span>8s</span>
                </div>
              </div>

              <div className="flex space-x-4">
                {!breathingActive ? (
                  <button
                    onClick={startBreathing}
                    className="flex items-center space-x-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                  >
                    <Play className="h-5 w-5" />
                    <span>Start Breathing</span>
                  </button>
                ) : (
                  <button
                    onClick={stopBreathing}
                    className="flex items-center space-x-2 px-6 py-3 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
                  >
                    <Pause className="h-5 w-5" />
                    <span>Stop</span>
                  </button>
                )}
                
                <button
                  onClick={resetBreathing}
                  className="flex items-center space-x-2 px-6 py-3 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  <RotateCcw className="h-5 w-5" />
                  <span>Reset</span>
                </button>
              </div>

              {breathingActive && (
                <div className="text-center">
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Cycle: {Math.floor(breathingCount / (breathingDuration * 2)) + 1}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Guided Meditations */}
        <div className="mb-8 bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                Guided Meditations
              </h2>
              <p className="text-gray-600 dark:text-gray-400">
                Relax with guided meditation sessions
              </p>
            </div>
            <Music className="h-6 w-6 text-purple-600 dark:text-purple-400" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {exercises.filter(ex => ex.type === 'meditation').map((meditation) => (
              <div
                key={meditation._id}
                className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 border border-gray-200 dark:border-gray-600"
              >
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold text-gray-900 dark:text-white">
                    {meditation.title}
                  </h3>
                  <span className="text-sm text-gray-500 dark:text-gray-400">
                    {formatTime(meditation.duration || 300)}
                  </span>
                </div>
                
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                  {meditation.description}
                </p>

                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {meditation.category}
                    </span>
                  </div>
                  
                  <button
                    onClick={() => startMeditation(meditation)}
                    className="flex items-center space-x-1 px-3 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-sm transition-colors"
                  >
                    <Play className="h-4 w-4" />
                    <span>Start</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Current Meditation Player */}
        {currentMeditation && (
          <div className="mb-8 bg-gradient-to-r from-purple-500 to-blue-500 rounded-xl p-6 text-white">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold mb-1">
                  {currentMeditation.title}
                </h3>
                <p className="text-purple-100">
                  {currentMeditation.description}
                </p>
              </div>
              <button
                onClick={stopMeditation}
                className="p-2 hover:bg-white/20 rounded-lg transition-colors"
              >
                ✕
              </button>
            </div>
            
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <button
                  onClick={() => setIsPlaying(!isPlaying)}
                  className="flex items-center justify-center w-12 h-12 bg-white/20 hover:bg-white/30 rounded-full transition-colors"
                >
                  {isPlaying ? <Pause className="h-6 w-6" /> : <Play className="h-6 w-6" />}
                </button>
                
                <div className="flex items-center space-x-2">
                  <span className="text-sm">{formatTime(currentTime)}</span>
                  <div className="w-32 h-1 bg-white/30 rounded-full">
                    <div 
                      className="h-1 bg-white rounded-full transition-all"
                      style={{ width: `${(currentTime / duration) * 100}%` }}
                    />
                  </div>
                  <span className="text-sm">{formatTime(duration)}</span>
                </div>
              </div>
              
              <div className="flex items-center space-x-2">
                <button className="p-2 hover:bg-white/20 rounded-lg transition-colors">
                  <Volume2 className="h-5 w-5" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Calming Quotes */}
        <div className="mb-8 bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                Daily Affirmations
              </h2>
              <p className="text-gray-600 dark:text-gray-400">
                Positive quotes to inspire and calm your mind
              </p>
            </div>
            <Quote className="h-6 w-6 text-green-600 dark:text-green-400" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {quotes.slice(0, 4).map((quote, index) => (
              <div
                key={index}
                className="p-6 bg-gradient-to-br from-green-50 to-blue-50 dark:from-green-900/20 dark:to-blue-900/20 rounded-lg border border-green-200 dark:border-green-800"
              >
                <div className="flex items-start space-x-3">
                  <Quote className="h-6 w-6 text-green-600 dark:text-green-400 mt-1 flex-shrink-0" />
                  <div>
                    <p className="text-gray-800 dark:text-gray-200 italic mb-2">
                      "{quote.text}"
                    </p>
                    {quote.author && (
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        — {quote.author}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Quick Relaxation Techniques */}
        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                Quick Relaxation Techniques
              </h2>
              <p className="text-gray-600 dark:text-gray-400">
                Simple techniques you can practice anywhere
              </p>
            </div>
            <Activity className="h-6 w-6 text-orange-600 dark:text-orange-400" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="p-4 bg-orange-50 dark:bg-orange-900/20 rounded-lg border border-orange-200 dark:border-orange-800">
              <div className="flex items-center space-x-3 mb-3">
                <Target className="h-6 w-6 text-orange-600 dark:text-orange-400" />
                <h3 className="font-semibold text-gray-900 dark:text-white">5-4-3-2-1 Technique</h3>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Name 5 things you can see, 4 you can touch, 3 you can hear, 2 you can smell, 1 you can taste.
              </p>
            </div>

            <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
              <div className="flex items-center space-x-3 mb-3">
                <Heart className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                <h3 className="font-semibold text-gray-900 dark:text-white">Progressive Relaxation</h3>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Tense and relax each muscle group from your toes to your head.
              </p>
            </div>

            <div className="p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg border border-purple-200 dark:border-purple-800">
              <div className="flex items-center space-x-3 mb-3">
                <Sparkles className="h-6 w-6 text-purple-600 dark:text-purple-400" />
                <h3 className="font-semibold text-gray-900 dark:text-white">Mindful Walking</h3>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Focus on each step, the sensation of your feet touching the ground.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Exercises; 