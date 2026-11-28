import express from 'express';
import { registerRider, loginRider, getRiderProfile, registerPushToken, riderAuth } from '../controller/RiderController.js';
import {
  getAvailableOrders,
  getMyActiveOrders,
  acceptOrder,
  declineOrder,
  updateOrderStatus,
  getRiderEarnings,
  updateRiderStatus,
  getOrderDetails,
  getOrderHistory
} from '../controller/RiderOrderController.js';

const router = express.Router();

// Authentication routes
router.post('/register', registerRider);
router.post('/login', loginRider);
router.get('/profile', riderAuth, getRiderProfile);
router.post('/register-push-token', riderAuth, registerPushToken);

// Order management routes (require authentication)
router.get('/orders/available', riderAuth, getAvailableOrders);
router.get('/orders/active', riderAuth, getMyActiveOrders);
router.post('/orders/accept', riderAuth, acceptOrder);
router.post('/orders/decline', riderAuth, declineOrder);
router.get('/orders/:orderId', riderAuth, getOrderDetails);
router.put('/orders/:orderId/status', riderAuth, updateOrderStatus);

// Rider status and earnings
router.put('/status', riderAuth, updateRiderStatus);
router.get('/earnings', riderAuth, getRiderEarnings);
router.get('/history', riderAuth, getOrderHistory);

export default router;