import express from 'express';
import {
  getCurrentSettings,
  getSettingsByVersion,
  updateSettings,
  updateStatus,
  getStatus,
  getSettingsHistory,
  getTrackingEvents,
  getAnalytics,
  resetSettings,
  getRestaurantStatus
} from '../controller/RestaurantSettingsController.js';
import { adminAuth } from '../middleware/adminAuth.js';

const router = express.Router();

// Public routes (no authentication required)
router.get('/current', getCurrentSettings);
router.get('/status', getRestaurantStatus);
router.get('/version/:version', getSettingsByVersion);

// Protected routes (admin authentication required)
router.use(adminAuth);

// Settings management
router.put('/update', updateSettings);
router.patch('/status', updateStatus);
router.get('/history', getSettingsHistory);
router.post('/reset', resetSettings);

// Real-time tracking
router.get('/tracking', getTrackingEvents);
router.get('/analytics', getAnalytics);

export default router; 