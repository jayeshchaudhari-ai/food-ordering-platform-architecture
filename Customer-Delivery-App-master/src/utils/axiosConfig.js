import axios from 'axios';
import { API_BASE_URL } from '../config';

// Create axios instance with default config
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    // Get token from localStorage
    const token = localStorage.getItem('token');

    // If token exists, add it to headers
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => {
    // Check if the response contains user data and isBlock is true
    if (response.data?.data?.isBlock === true) {
      localStorage.removeItem('token');
      localStorage.removeItem('userData');
      alert('Your account has been blocked. Please contact support.');
      window.location.href = '/login';
      return Promise.reject(new Error('Blocked user'));
    }
    return response;
  },
  (error) => {
    // Handle 401 Unauthorized and 403 Forbidden errors
    if (error.response?.status === 401 || error.response?.status === 403) {
      localStorage.removeItem('token');
      localStorage.removeItem('userData');
      
      // Clear redux persist to prevent infinite loop of fetching user data
      try {
        const keysToRemove = [];
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && (key.startsWith('persist:') || key === 'user')) {
                keysToRemove.push(key);
            }
        }
        keysToRemove.forEach(key => localStorage.removeItem(key));
      } catch (e) {
        console.error('Failed to clear persist cache', e);
      }
      
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api; 