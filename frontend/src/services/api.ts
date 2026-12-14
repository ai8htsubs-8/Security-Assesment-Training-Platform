const API_BASE_URL = '/api';

// Generic fetch function with error handling
const fetchAPI = async (endpoint: string, options: RequestInit = {}) => {
  const url = `${API_BASE_URL}${endpoint}`;

  const defaultOptions: RequestInit = {
    headers: {
      'Content-Type': 'application/json',
    },
  };

  const config = {
    ...defaultOptions,
    ...options,
    headers: {
      ...defaultOptions.headers,
      ...options.headers,
    },
  };

  try {
    const response = await fetch(url, config);

    if (!response.ok) {
      // Try to parse error response
      let errorMessage = `HTTP error! status: ${response.status}`;
      try {
        const errorData = await response.json();
        if (errorData.detail) {
          errorMessage = typeof errorData.detail === 'object'
            ? JSON.stringify(errorData.detail)
            : errorData.detail;
        }
      } catch (e) {
        // If we can't parse JSON, use the text response
        try {
          const errorText = await response.text();
          if (errorText) {
            errorMessage = errorText;
          }
        } catch (e) {
          // If we can't get text either, stick with the status
        }
      }

      // Log full error details to console
      console.error(`API request failed for ${url}:`, {
        status: response.status,
        statusText: response.statusText,
        url: url,
        errorMessage: errorMessage
      });

      throw new Error(errorMessage);
    }

    // Handle responses that might not have a JSON body
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      return await response.json();
    } else {
      // For responses without JSON body (like some DELETE operations), return empty object or text
      const text = await response.text();
      try {
        return JSON.parse(text);
      } catch {
        // If response is not JSON, return the text or empty object
        return text ? { message: text } : {};
      }
    }
  } catch (error) {
    // Handle network errors specifically
    if (error instanceof TypeError && error.message === 'Failed to fetch') {
      console.error(`Network error for ${url}:`, error);
      throw new Error('Unable to connect to the server. Please check your internet connection and try again.');
    }
    console.error(`API request failed for ${url}:`, error);
    throw error;
  }
};

// User endpoints
export const userAPI = {
  getCurrentUser: async () => {
    return fetchAPI('/users/me');
  },

  updateMyProfile: async (profileData: { full_name: string; department: string }) => {
    return fetchAPI('/users/me', {
      method: 'PUT',
      body: JSON.stringify(profileData),
    });
  },
};

export const courseAPI = {
  getCourse: async (courseId: number) => {
    return fetchAPI(`/courses/${courseId}`);
  },
};

// Training endpoints
export const trainingAPI = {
  startTrainingSession: async (userId: number, courseId: number) => {
    return fetchAPI('/training/sessions/', {
      method: 'POST',
      body: JSON.stringify({ user_id: userId, course_id: courseId }),
    });
  },

  getTrainingProgress: async (sessionId: number) => {
    return fetchAPI(`/training/sessions/${sessionId}/progress`);
  },

  recordSlideProgress: async (sessionId: number, slideId: number, timeSpent: number) => {
    return fetchAPI(`/training/sessions/${sessionId}/progress`, {
      method: 'POST',
      body: JSON.stringify({
        training_session_id: sessionId,
        slide_id: slideId,
        time_spent: timeSpent,
      }),
    });
  },

  recordQuizAttempt: async (sessionId: number, slideProgressId: number, quizId: number, selectedAnswer: string) => {
    return fetchAPI(`/training/sessions/${sessionId}/quiz`, {
      method: 'POST',
      body: JSON.stringify({
        slide_progress_id: slideProgressId,
        quiz_id: quizId,
        selected_answer: selectedAnswer,
      }),
    });
  },

  getMyCoursesProgress: async () => {
    return fetchAPI('/training/my-courses');
  },
};
