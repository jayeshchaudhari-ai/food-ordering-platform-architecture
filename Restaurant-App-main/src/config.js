// API Configuration
const isDevelopment = process.env.NODE_ENV === 'development';

// TOGGLE THIS VARIABLE TO SWITCH BETWEEN PRODUCTION AND DEVELOPMENT
export const IS_PRODUCTION = false; // Set to true for production

export const API_BASE_URL = IS_PRODUCTION
  ? 'https://api2.regalchoice.in/api'
  : 'http://localhost:5001/api';


// Fallback URLs for different environments
export const FALLBACK_URLS = {
  localhost: 'http://localhost:5001/api',
  network: 'http://192.168.1.4:5001/api',
  production: 'https://api2.regalchoice.in/api'
};

// Debug mode - set to true to see detailed API logs
export const DEBUG_MODE = isDevelopment;

// App Configuration
export const APP_NAME = 'FoodApp Admin';
export const ADMIN_APP_VERSION = '1.0.0';

// Image Configuration
export const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

// API Timeout Configuration
export const API_TIMEOUT = 10000; // 10 seconds
export const API_RETRY_ATTEMPTS = 3;

// Upload Configuration
export const UPLOADS_URL = `${API_BASE_URL.replace('/api', '')}/uploads`;

// Order Configuration
export const ORDER_STATUSES = {
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  PREPARING: 'preparing',
  READY: 'ready',
  OUT_FOR_DELIVERY: 'out_for_delivery',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled'
};

// Pagination Configuration
export const DEFAULT_PAGE_SIZE = 10;
export const MAX_PAGE_SIZE = 100; 
