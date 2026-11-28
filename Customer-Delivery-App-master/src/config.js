// TOGGLE THIS VARIABLE TO SWITCH BETWEEN PRODUCTION AND DEVELOPMENT
export const IS_PRODUCTION = false; // Set to true for production

const isDev = import.meta.env.MODE === 'development';

export const API_BASE_URL = IS_PRODUCTION
  ? 'https://api2.regalchoice.in/api'
  : 'http://localhost:5001/api';

export const FALLBACK_URLS = {
  localhost: 'http://localhost:5001/api',
  network: 'http://192.168.1.4:5001/api',
  production: 'https://api2.regalchoice.in/api'
};

export const DEBUG_MODE = isDev;


// Razorpay Configuration
export const RAZORPAY_CONFIG = {
  key_id: IS_PRODUCTION ? import.meta.env.VITE_RAZORPAY_KEY_ID || 'rzp_live_bXhIBgeiAxqpNZ' : 'rzp_test_C5FbUMSpwbMgPz',
  currency: 'INR',
  name: 'New Regal Palace',
  description: 'Food Order Payment',
  theme: {
    color: '#1976d2'
  }
};

// Google Maps Configuration
// For production, you need to set VITE_GOOGLE_MAPS_API_KEY in your deployment environment
// The fallback key may have domain restrictions and won't work in production
export const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || 'AIzaSyAoEwoe2tDPBdWj2jPjvPEImOU0fGBo180';
export const GOOGLE_MAPS_MAP_ID = import.meta.env.VITE_GOOGLE_MAPS_MAP_ID || 'DEMO_MAP_ID';

// App Configuration
export const APP_NAME = 'FoodApp';
export const DEFAULT_LOCATION = {
  lat: 22.7196, // Default: Indore
  lng: 75.8577,
};

// Cart Configuration
export const CART_DISCOUNT_THRESHOLD = 500;
export const CART_DISCOUNT_PERCENTAGE = 10;
export const MIN_DISCOUNT = 120;

// Image Configuration
export const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

// API Timeout Configuration
export const API_TIMEOUT = 10000; // 10 seconds
export const API_RETRY_ATTEMPTS = 3;

export const SOCKET_URL = IS_PRODUCTION
  ? 'https://api2.regalchoice.in'
  : 'http://localhost:5001';

// For restaurant open/close toggle:
// GET:   /api/restaurant-settings/status
// PATCH: /api/restaurant-settings/status
// (see backend: Food-App-Api-main/src/routes/RestaurantSettingsRoutes.js)
