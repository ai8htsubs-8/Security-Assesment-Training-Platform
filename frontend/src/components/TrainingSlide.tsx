import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useLearner } from '../contexts/LearnerContext';
import Certificate from './Certificate';
import { courseAPI, trainingAPI } from '../services/api';
import AppShell from './layout/AppShell';
import '../styles/training.css';

interface Quiz {
  id: number;
  question: string;
  options: {
    a: string;
    b: string;
    c: string;
    d: string;
  };
  correctAnswer: string;
  explanation: string;
}

interface Slide {
  id: number;
  slideNumber: number;
  title: string;
  content: string;
  timerDuration: number; // in seconds
  quizzes: Quiz[]; // Add quizzes to the slide interface
}

// API response interfaces with snake_case field names matches backend/app/schemas/course.py
interface APIQuiz {
  id: number;
  question: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_answer: string; // 'a', 'b', 'c', 'd'
  explanation: string;
  created_at: string;
  updated_at: string;
}

interface APISlide {
  id: number;
  slide_number: number;
  title: string;
  content: string;
  timer_duration: number;
  quizzes: APIQuiz[];
  course_id: number;
  created_at: string;
  updated_at: string;
}

interface APICourse {
  id: number;
  title: string;
  description: string;
  duration_minutes: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  slides: APISlide[];
}

interface Course {
  id: number;
  title: string;
  description: string;
  durationMinutes: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  slides: Slide[];
}

const TrainingSlide: React.FC = () => {
  const { courseId, slideId } = useParams<{ courseId: string; slideId: string }>();
  const moduleId = courseId;
  const navigate = useNavigate();
  const { user } = useLearner();

  // Create stable references for dependencies

  const userStable = useMemo(() => user ? `${user.id}-${user.employee_id}` : null, [user]);

  const [slide, setSlide] = useState<Slide | null>(null);
  const [course, setCourse] = useState<Course | null>(null);
  const [timeLeft, setTimeLeft] = useState<number>(60);
  const [isActive, setIsActive] = useState<boolean>(true);
  const [showQuiz, setShowQuiz] = useState<boolean>(false);
  const [selectedAnswer, setSelectedAnswer] = useState<string>('');
  const [quizResult, setQuizResult] = useState<{ correct: boolean; explanation: string } | null>(null);
  const [canProceed, setCanProceed] = useState<boolean>(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCertificate, setShowCertificate] = useState<boolean>(false);
  const [tabSwitchCount, setTabSwitchCount] = useState<number>(0);
  const [trainingSessionId, setTrainingSessionId] = useState<number | null>(null);
  const [slideProgressId, setSlideProgressId] = useState<number | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef<number>(Date.now());
  const timeSpentRef = useRef<number>(0);

  // Timer effect
  useEffect(() => {
    if (!loading && isActive && timeLeft > 0 && !showQuiz && !showCertificate) {
      timerRef.current = setTimeout(() => {
        setTimeLeft(timeLeft - 1);
        timeSpentRef.current += 1;
      }, 1000);
    } else if (timeLeft === 0 && !showQuiz && !showCertificate && !canProceed) {
      // When timer expires, show quiz if available
      if (slide && slide.quizzes && slide.quizzes.length > 0) {
        setShowQuiz(true);
      } else {
        setCanProceed(true);
        // Save progress to backend when timer completes
        saveSlideProgress();
      }
    }

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [loading, isActive, timeLeft, showQuiz, showCertificate, slide, canProceed]);

  // Handle window blur/focus for tab detection
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        setIsActive(false);
        setTabSwitchCount(prev => prev + 1);
      } else {
        setIsActive(true);
      }
    };

    const handleBlur = () => {
      setIsActive(false);
      setTabSwitchCount(prev => prev + 1);
    };

    const handleFocus = () => {
      setIsActive(true);
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
    };
  }, []);

  // Fetch slide content from API
  useEffect(() => {
    let isMounted = true;  // Flag to track component mount status

    const fetchSlideContent = async () => {
      if (!user || !moduleId || !slideId) {
        if (!moduleId || !slideId) {
          setError('Module ID or Slide ID is missing');
        }
        return;
      }

      try {
        setLoading(true);
        setError(null);

        let currentCourse = course;

        // Only fetch if we don't already have the course data for this module
        if (!course || course.id !== parseInt(moduleId)) {
          // Fetch course data which includes slides

          const apiCourseData = await courseAPI.getCourse(parseInt(moduleId));

          // Check if component is still mounted before updating state
          if (!isMounted) {
            return;
          }

          // Check if course data is valid
          if (!apiCourseData || !apiCourseData.id) {
            throw new Error('Invalid course data received from server');
          }

          // Convert API response to our expected format
          // NOTE: API returns snake_case, we convert to camelCase
          const convertedCourse: Course = {
            id: apiCourseData.id,
            title: apiCourseData.title,
            description: apiCourseData.description,
            durationMinutes: apiCourseData.duration_minutes || 60,
            isActive: apiCourseData.is_active,
            createdAt: apiCourseData.created_at,
            updatedAt: apiCourseData.updated_at,
            slides: apiCourseData.slides.map((slide: APISlide) => ({
              id: slide.id,
              slideNumber: slide.slide_number, // Map snake_case to camelCase
              title: slide.title,
              content: slide.content,
              timerDuration: slide.timer_duration || 60,
              quizzes: slide.quizzes ? slide.quizzes.map((quiz: APIQuiz) => ({
                id: quiz.id,
                question: quiz.question,
                options: {
                  a: quiz.option_a || '',
                  b: quiz.option_b || '',
                  c: quiz.option_c || '',
                  d: quiz.option_d || ''
                },
                // Backend returns 'a', 'b', 'c', or 'd' directly
                correctAnswer: quiz.correct_answer || 'a',
                explanation: quiz.explanation
              })) : []
            }))
          };

          setCourse(convertedCourse);
          currentCourse = convertedCourse;
        }

        if (!currentCourse) {
          setError(`Failed to load course ${moduleId}`);
          setLoading(false);
          return;
        }

        // Use currentCourse instead of convertedCourse for the rest of path
        const convertedCourse = currentCourse;

        // Set the timer duration based on the course data
        if (convertedCourse.slides && convertedCourse.slides.length > 0) {
          // Find slide by id (slideId from URL is actually the slide id)
          const slideData = convertedCourse.slides.find((s: Slide) => s.id === parseInt(slideId));
          if (slideData) {
            setSlide(slideData);
            // Record each slide against its own required duration and progress ID.
            timeSpentRef.current = 0;
            setSlideProgressId(null);
            setTimeLeft(slideData.timerDuration);
            setCanProceed(false);
            setShowQuiz(false);
            setQuizResult(null);
            setSelectedAnswer('');
            setIsActive(true);

            if (!trainingSessionId) {
              const session = await trainingAPI.startTrainingSession(user.id, convertedCourse.id);
              if (!isMounted) return;
              setTrainingSessionId(session.id);
            }
          } else {
            const availableSlides = convertedCourse.slides.map(s => s.slideNumber).join(', ');
            setError(`Slide ${slideId} not found in course ${moduleId}. Available slides: ${availableSlides}`);
          }
        } else {
          setError(`No slides found in course ${moduleId}`);
        }

        if (isMounted) {
          setLoading(false);
        }
      } catch (err: any) {
        if (!isMounted) {
          return;
        }

        console.error('Error fetching slide content:', err);
        // Log full error details to the browser console
        console.error('Full error details:', {
          name: err.name,
          message: err.message,
          stack: err.stack,
          status: err.status,
          response: err.response
        });

        // Show the backend error message (if available) instead of a generic message
        let errorMessage = 'Failed to load slide content';
        if (err.message) {
          errorMessage += `: ${err.message}`;
        } else if (typeof err === 'string') {
          errorMessage += `: ${err}`;
        }

        setError(errorMessage);
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchSlideContent();

    // Cleanup function to set isMounted to false when component unmounts
    return () => {
      isMounted = false;
    };
  }, [moduleId, slideId, userStable]); // Use stable references

  // Refresh progress from backend
  const refreshProgress = async () => {
    if (!trainingSessionId) return;

    try {
      const progressResponse = await trainingAPI.getTrainingProgress(trainingSessionId);

      // Update state based on backend response
      setCanProceed(progressResponse.can_proceed);
      // Other state updates as needed
    } catch (err: any) {
      console.error('Error refreshing progress:', err);
    }
  };

  // Save slide progress to backend
  const saveSlideProgress = async () => {
    if (!trainingSessionId || !slide) return null;

    try {
      // Create or update slide progress with actual time spent
      const progressResponse = await trainingAPI.recordSlideProgress(
        trainingSessionId,
        slide.id,
        timeSpentRef.current
      );

      // Store the slide progress ID for quiz attempts
      if (progressResponse && progressResponse.id) {
        setSlideProgressId(progressResponse.id);
        return progressResponse.id;
      }
      return null;
    } catch (err: any) {
      console.error('Error saving slide progress:', err);
      return null;
    }
  };

  // Handle quiz submission
  const handleQuizSubmit = async () => {
    if (!slide || !trainingSessionId) return;

    // For now, we'll check the first quiz
    const currentQuiz = slide.quizzes[0];
    const isCorrect = selectedAnswer === currentQuiz.correctAnswer;

    setQuizResult({
      correct: isCorrect,
      explanation: currentQuiz.explanation
    });

    // Save quiz attempt to backend
    try {
      // First, save slide progress if not already saved
      let progressId = slideProgressId;
      if (!progressId) {
        progressId = await saveSlideProgress();
      }

      // If we still don't have a progress ID, we can't record the quiz attempt
      if (!progressId) {
        console.error('Cannot record quiz attempt: no slide progress ID');
        return;
      }

      // Save the quiz attempt to backend
      await trainingAPI.recordQuizAttempt(
        trainingSessionId,
        progressId,
        currentQuiz.id,
        selectedAnswer
      );

      // Refresh progress after quiz submission
      await refreshProgress();
    } catch (err: any) {
      console.error('Error saving quiz attempt:', err);
    }

    // If correct, allow proceeding to next slide
    if (isCorrect) {
      setCanProceed(true);
    }
  };

  const handleQuizContinue = () => {
    setShowQuiz(false);
  };

  // Handle next slide navigation
  const handleNext = async () => {
    if (!moduleId || !slideId || !course || !slide) return;

    // Find the current slide index in the course slides array
    const currentIndex = course.slides.findIndex(s => s.id === slide.id);
    const isLastSlide = currentIndex === course.slides.length - 1;

    if (isLastSlide) {
      // Check if ALL slides are completed before showing certificate
      try {
        const progressResponse = await trainingAPI.getMyCoursesProgress();

        // Find the current course in the progress response
        const currentCourseProgress = progressResponse.find((c: any) => c.id === parseInt(moduleId));

        if (currentCourseProgress && currentCourseProgress.status === 'completed') {
          // All slides completed - show certificate
          setShowCertificate(true);
        } else {
          // Not all slides completed - redirect to dashboard with message
          alert(`Please complete all ${course.slides.length} slides to receive your certificate. Current progress: ${currentCourseProgress?.completedSlides || 0}/${course.slides.length}`);
          navigate('/employee/dashboard');
        }
      } catch (err: any) {
        console.error('Error checking course completion:', err);
        alert('Could not confirm course completion. Please try again.');
      }
    } else {
      // Navigate to next slide
      const nextSlide = course.slides[currentIndex + 1];
      navigate(`/employee/training/${moduleId}/slide/${nextSlide.id}`);
    }
  };

  // Handle previous slide navigation
  const handlePrevious = () => {
    if (!moduleId || !slideId || !course || !slide) return;

    // Find the current slide index in the course slides array
    const currentIndex = course.slides.findIndex(s => s.id === slide.id);
    if (currentIndex > 0) {
      const previousSlide = course.slides[currentIndex - 1];
      navigate(`/employee/training/${moduleId}/slide/${previousSlide.id}`);
    }
  };

  if (loading) {
    return (
      <AppShell title="Training Module" user={user}>
        <div className="bg-surface rounded-2xl shadow-card p-8 flex items-center justify-center w-full max-w-4xl">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading slide content...</p>
          </div>
        </div>
      </AppShell>
    );
  }

  // Render quiz if it should be shown
  if (showQuiz && slide && slide.quizzes && slide.quizzes.length > 0) {
    const currentQuiz = slide.quizzes[0]; // For now, we'll use the first quiz

    return (
      <AppShell title="Training Module" user={user}>
        <div className="bg-surface rounded-2xl shadow-card p-6 md:p-8 w-full max-w-4xl">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Quiz Question</h2>
            <p className="text-gray-700">{currentQuiz.question}</p>
          </div>

          <div className="space-y-3 mb-6">
            {['a', 'b', 'c', 'd'].map((option) => (
              <div key={option} className="flex items-center">
                <input
                  id={`option-${option}`}
                  name="quiz-answer"
                  type="radio"
                  value={option}
                  checked={selectedAnswer === option}
                  onChange={(e) => setSelectedAnswer(e.target.value)}
                  className="h-4 w-4 text-primary border-gray-300 focus:ring-primary"
                  disabled={quizResult !== null && quizResult.correct}
                />
                <label htmlFor={`option-${option}`} className="ml-3 block text-sm font-medium text-gray-700">
                  {currentQuiz.options[option as keyof typeof currentQuiz.options]}
                </label>
              </div>
            ))}
          </div>

          {quizResult && (
            <div className={`p-4 rounded-xl mb-4 ${quizResult.correct ? 'bg-green-50 border border-green-100' : 'bg-red-50 border border-red-100'}`}>
              <p className={`text-sm font-medium ${quizResult.correct ? 'text-green-800' : 'text-red-800'}`}>
                {quizResult.correct ? 'Correct!' : 'Incorrect!'}
              </p>
              <p className="text-sm mt-1 text-gray-700">
                {currentQuiz.explanation}
              </p>
            </div>
          )}

          <div className="flex justify-end space-x-3">
            {quizResult && !quizResult.correct && (
              <button
                type="button"
                onClick={() => {
                  setQuizResult(null);
                  setSelectedAnswer('');
                }}
                className="inline-flex justify-center py-2 px-4 border border-gray-300 shadow-sm text-sm font-medium rounded-full text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary"
              >
                Try Again
              </button>
            )}
            <button
              type="button"
              onClick={quizResult !== null && quizResult.correct ? handleQuizContinue : handleQuizSubmit}
              disabled={!selectedAnswer}
              className={`inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-full text-white ${(!selectedAnswer)
                ? 'bg-gray-400'
                : 'bg-primary hover:bg-primary-dark'
                } focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary`}
            >
              {quizResult !== null && quizResult.correct ? 'Continue' : 'Submit Answer'}
            </button>
          </div>
        </div>
      </AppShell>
    );
  }

  if (error) {
    return (
      <AppShell title="Training Module" user={user}>
        <div className="bg-surface rounded-2xl shadow-card p-8 w-full max-w-4xl">
          <div className="text-center">
            <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100">
              <svg className="h-6 w-6 text-red-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h3 className="mt-4 text-lg font-medium text-gray-900">Error Loading Content</h3>
            <p className="mt-2 text-sm text-gray-500">{error}</p>
            <div className="mt-6">
              <button
                type="button"
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-full shadow-sm text-white bg-primary hover:bg-primary-dark focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary"
                onClick={() => window.location.reload()}
              >
                Retry
              </button>
            </div>
          </div>
        </div>
      </AppShell>
    );
  }

  if (showCertificate && course) {
    return (
      <AppShell title="Training Completed" user={user}>
        <Certificate
          userName={user?.full_name || 'Employee'}
          courseTitle={course?.title || 'Training Module'}
          completionDate={new Date().toLocaleDateString()}
        />
      </AppShell>
    );
  }

  if (!slide) {
    return (
      <AppShell title="Training Module" user={user}>
        <div className="flex items-center justify-center bg-surface rounded-2xl shadow-card p-8">
          <div className="text-center">
            <h3 className="text-lg font-medium text-gray-900">Slide Not Found</h3>
            <p className="mt-2 text-sm text-gray-500">The requested slide could not be found.</p>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell title="Training Module" user={user}>
      {/* Progress Bar */}
      <div className="slide-progress">
        <div
          className="slide-progress-bar"
          style={{ width: `${((slide.slideNumber) / (course?.slides?.length || 1)) * 100}%` }}
        />
      </div>

      {/* Professional Header */}
      <div className="slide-header">
        <img src="/training.svg" alt="" className="h-10 w-10" />
        <div className="slide-header-title">
          {course?.title}
        </div>
        <div className="slide-counter">
          {slide.slideNumber} / {course?.slides?.length || 0}
        </div>
      </div>

      {/* Tab switch warning */}
      {tabSwitchCount > 0 && (
        <div className="mt-2 inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-yellow-100 text-yellow-800">
          <svg className="h-4 w-4 mr-1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          Warning: Tab switching detected ({tabSwitchCount} times)
        </div>
      )}

      {/* Content - Centered */}
      <div className="flex justify-center w-full">
        <div className="bg-surface border border-gray-100 rounded-2xl shadow-card overflow-hidden w-full max-w-4xl">
          <div className="p-6">
            <div
              className="prose max-w-none"
              dangerouslySetInnerHTML={{ __html: slide.content }}
            />
          </div>
        </div>
      </div>

      {/* Navigation */}
      {!showQuiz && (
        <div className="slide-navigation">
          <button
            type="button"
            className="slide-nav-button"
            onClick={handlePrevious}
            disabled={slide.slideNumber === 1}
          >
            ← Previous
          </button>
          <div className="slide-timer">
            <span className="timer-icon">⏱</span>
            <span>
              {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}
            </span>
          </div>
          <button
            type="button"
            className="slide-nav-button"
            onClick={handleNext}
            disabled={!canProceed}
          >
            {slide.slideNumber === (course?.slides?.length || 0) ? 'Finish Module →' : 'Next →'}
          </button>
        </div>
      )}
    </AppShell>
  );
};

export default TrainingSlide;
