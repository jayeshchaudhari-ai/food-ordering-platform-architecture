import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// TOGGLE THIS VARIABLE TO SWITCH BETWEEN PRODUCTION AND DEVELOPMENT
export const IS_PRODUCTION = true; // Set to true for production

// API URL Configuration
// For Physical Device: Use your computer's local IP (192.168.1.4)
// For Android Emulator: Use 'http://10.0.2.2:5001/api'
// For iOS Simulator: Use 'http://localhost:5001/api'
export const API_URL = IS_PRODUCTION
  // ? 'https://api2.regalchoice.in/api'
  ? 'https://food-app-api-1.onrender.com/api'
  : 'http://192.168.1.4:5001/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem('riderToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export default api;
