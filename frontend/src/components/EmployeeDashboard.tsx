import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLearner } from '../contexts/LearnerContext';
import { courseAPI, trainingAPI } from '../services/api';
import AppShell from './layout/AppShell';

interface TrainingCourse {
  id: number;
  title: string;
  description: string;
  durationMinutes: number;
  progress: number;
  status: 'not_started' | 'in_progress' | 'completed';
  totalSlides?: number;
  completedSlides?: number;
  failedAttempts?: number;
}

const EmployeeDashboard: React.FC<{ showStats?: boolean; title?: string }> = ({ showStats = true, title = "Security Training Dashboard" }) => {
  const [courses, setCourses] = useState<TrainingCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { user } = useLearner();
  const navigate = useNavigate();

  // Calculate Course Statistics - Fix #11
  const completedCourses = courses.filter(c => c.status === 'completed').length;
  const inProgressCourses = courses.filter(c => c.status === 'in_progress').length;
  const notStartedCourses = courses.filter(c => c.status === 'not_started').length;
  const totalCourses = courses.length;
  const completionPercentage = totalCourses > 0 ? Math.round((completedCourses / totalCourses) * 100) : 0;

  // Fetch courses and progress from API
  useEffect(() => {
    let isMounted = true;

    const fetchCoursesAndProgress = async () => {
      if (!user) return;

      try {
        setLoading(true);
        setError(null);
        const coursesData = await trainingAPI.getMyCoursesProgress();

        if (isMounted) {
          setCourses(coursesData);
          setLoading(false);
        }
      } catch (err: any) {
        console.error('Error fetching courses:', err);
        if (isMounted) {
          setError('Failed to load courses');
          setLoading(false);
        }
      }
    };

    fetchCoursesAndProgress();
    return () => { isMounted = false; };
  }, [user]);

  const startTraining = async (courseId: number) => {
    // Start a new training session and navigate to the first slide
    if (user) {
      try {
        // Fetch the course to get the first slide ID
        const courseData = await courseAPI.getCourse(courseId);

        if (courseData && courseData.slides && courseData.slides.length > 0) {
          // Sort slides by slide_number to get the first slide
          const sortedSlides = [...courseData.slides].sort((a: any, b: any) => {
            const aNum = a.slide_number || a.slideNumber || 0;
            const bNum = b.slide_number || b.slideNumber || 0;
            return aNum - bNum;
          });

          const firstSlide = sortedSlides[0];
          const firstSlideId = firstSlide.id;

          navigate(`/employee/training/${courseId}/slide/${firstSlideId}`);
        } else {
          console.error('No slides found in course data');
          // setError(`Course ${courseId} has no slides available`);
        }
      } catch (err: any) {
        console.error('Error starting training:', err);
        // setError(`Failed to start training: ${err.message || 'Unknown error'}`);
      }
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-800';
      case 'in_progress': return 'bg-yellow-100 text-yellow-800';
      case 'not_started': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <AppShell
      title={title}
      user={user}
    >
      {loading ? (
        <div className="flex justify-center items-center h-64 bg-surface rounded-2xl shadow-card p-8">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      ) : error ? (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded relative" role="alert">
          <strong className="font-bold">Error:</strong>
          <span className="block sm:inline"> {error}</span>
        </div>
      ) : (
        <div className="max-w-6xl mx-auto">
          {showStats && (
            <div className="mb-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Welcome back, {user?.full_name?.split(' ')[0]}!</h2>
              <p className="text-gray-600">Track your progress and compliance.</p>
            </div>
          )}

          {!showStats && (
            <div className="mb-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">My Trainings</h2>
              <p className="text-gray-600">View and manage all your assigned courses.</p>
            </div>
          )}

          {/* Stats Section - Conditionally rendered */}
          {showStats && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">

              {/* Card 1: Course Statistics - Fix #11 */}
              <div className="bg-surface rounded-2xl shadow-card p-6">
                <h3 className="text-lg font-bold text-gray-900 mb-6">Course Statistics</h3>
                <div className="flex flex-col items-center">
                  {/* Large Donut */}
                  <div className="relative h-48 w-48 mb-8">
                    <svg className="h-full w-full transform -rotate-90" viewBox="0 0 36 36">
                      <path
                        className="text-gray-100"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3"
                        strokeLinecap="round"
                      />
                      <path
                        className="text-green-500 transition-all duration-1000 ease-out"
                        strokeDasharray={`${Math.round(completionPercentage)}, 100`}
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3"
                        strokeLinecap="round"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-4xl font-bold text-gray-900">
                        {completionPercentage}%
                      </span>
                      <span className="text-sm text-gray-500 font-medium mt-1">Total passing</span>
                    </div>
                  </div>

                  {/* Legend - Course Statistics */}
                  <div className="w-full flex justify-between px-8">
                    <div className="flex flex-col items-center">
                      <span className="text-xs font-semibold text-gray-500 mb-2">COMPLETED</span>
                      <div className="flex items-center space-x-2">
                        <div className="h-6 w-6 rounded-full bg-green-500 flex items-center justify-center">
                          <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                        </div>
                        <span className="text-xl font-bold text-gray-800">{completedCourses}</span>
                      </div>
                    </div>
                    <div className="flex flex-col items-center">
                      <span className="text-xs font-semibold text-gray-500 mb-2">IN PROGRESS</span>
                      <div className="flex items-center space-x-2">
                        <div className="h-6 w-6 rounded-full bg-yellow-500 flex items-center justify-center">
                          <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                        </div>
                        <span className="text-xl font-bold text-gray-800">{inProgressCourses}</span>
                      </div>
                    </div>
                    <div className="flex flex-col items-center">
                      <span className="text-xs font-semibold text-gray-500 mb-2">NOT STARTED</span>
                      <div className="flex items-center space-x-2">
                        <div className="h-6 w-6 rounded-full bg-gray-400 flex items-center justify-center">
                          <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M20 12H4" /></svg>
                        </div>
                        <span className="text-xl font-bold text-gray-800">{notStartedCourses}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Card 2: Active Frameworks ( Active Courses ) */}
              <div className="bg-surface rounded-2xl shadow-card p-6">
                <h3 className="text-lg font-bold text-gray-900 mb-6">Active Frameworks</h3>
                <div className="flex items-center justify-between">

                  {/* Main Donut (Current Focus) */}
                  <div className="flex flex-col items-center">
                    <div className="relative h-40 w-40 mb-2">
                      <svg className="h-full w-full transform -rotate-90" viewBox="0 0 36 36">
                        <path
                          className="text-gray-100"
                          d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="3"
                          strokeLinecap="round"
                        />
                        {/* Using the first active/pending course for the 'main' view */}
                        <path
                          className="text-red-400 transition-all duration-1000 ease-out"
                          strokeDasharray={`${Math.round((courses[0]?.progress || 0))}, 100`}
                          d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="3"
                          strokeLinecap="round"
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-3xl font-bold text-gray-900">
                          {courses[0] ? Math.round(courses[0].progress || 0) : 0}%
                        </span>
                        <span className="text-xs text-gray-500 font-medium mt-1">Total passing</span>
                      </div>
                    </div>
                    <span className="text-md font-bold text-gray-800">{courses[0]?.title.split(':')[0] || 'Security'}</span>
                    <div className="flex items-center space-x-4 mt-2 text-xs text-gray-600">
                      <div className="flex items-center"><svg className="w-3 h-3 mr-1 text-black" fill="currentColor" viewBox="0 0 24 24"><path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg> {courses[0]?.completedSlides || 0}</div>
                      <div className="flex items-center"><svg className="w-3 h-3 mr-1 text-black" fill="currentColor" viewBox="0 0 24 24"><path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg> {courses[0]?.totalSlides || 15}</div>
                      <div className="flex items-center"><svg className="w-3 h-3 mr-1 text-black" fill="currentColor" viewBox="0 0 24 24"><path d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg> 0</div>
                    </div>
                  </div>

                  {/* List (Other Frameworks) */}
                  <div className="flex-1 ml-8">
                    <h4 className="text-sm font-medium text-gray-500 mb-4">Available Frameworks</h4>
                    <div className="space-y-4">
                      {courses.slice(1, 4).map((course) => (
                        <div key={course.id} className="flex flex-col">
                          <div className="flex items-center mb-1">
                            {/* Simple Icon based on ID or index */}
                            <div className="text-gray-600 mr-2">
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                            </div>
                            <span className="text-sm font-bold text-gray-700 truncate w-32">{course.title.split(':')[0]}</span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-1.5 ml-7 w-32">
                            <div className="bg-green-500 h-1.5 rounded-full" style={{ width: `${course.progress}%` }}></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                </div>
              </div>

            </div>
          )}

          <div>
            <h3 className="text-xl font-bold text-gray-900 mb-4">Your Training Courses</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {courses.map((course) => (
              <div key={course.id} className="bg-surface border border-gray-100 rounded-2xl shadow-card overflow-hidden hover:shadow-card-lg transition-shadow duration-200">
                <div className="p-6">
                  <div className="flex justify-between items-start">
                    <h3 className="text-xl font-semibold text-gray-900">{course.title}</h3>
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(course.status)}`}>
                      {course.status.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="mt-2 text-gray-600 text-sm">{course.description}</p>

                  <div className="mt-4">
                    <div className="flex justify-between text-sm text-gray-600 mb-1">
                      <span>Progress</span>
                      <span>{course.progress}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-primary h-2 rounded-full"
                        style={{ width: `${Math.max(0, Math.min(100, course.progress || 0))}%` }}
                      ></div>
                    </div>
                    {course.totalSlides && course.completedSlides !== undefined && (
                      <div className="text-xs text-gray-500 mt-1">
                        Slide {course.completedSlides} of {course.totalSlides}
                      </div>
                    )}
                  </div>

                  <div className="mt-6">
                    <button
                      onClick={() => startTraining(course.id)}
                      className="w-full bg-primary hover:bg-primary-dark text-white py-2 px-4 rounded-full hover:shadow-card transition duration-200"
                    >
                      {course.status === 'not_started' ? 'Start Training' :
                        course.status === 'in_progress' ? 'Continue Training' : 'Review Training'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </AppShell>
  );
};

export default EmployeeDashboard;
