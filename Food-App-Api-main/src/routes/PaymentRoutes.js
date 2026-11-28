import express from 'express';
import {
  createOrder,
  verifyPayment,
  getPaymentStatus,
  updatePaymentStatus,
  getPaymentMethods,
  refundPayment,
  getRefundStatus,
  getCustomerRefunds,
  getOrderRefunds,
  checkRefundEligibility
} from '../controller/PaymentController.js';
import { adminAuth } from '../middleware/adminAuth.js';
import { customerAuth } from '../middleware/customerAuth.js';

const router = express.Router();

// Payment routes
router.post('/create-order', customerAuth, createOrder);
router.post('/verify', customerAuth, verifyPayment);
router.get('/status/:orderId', getPaymentStatus);
router.put('/status/:orderId', adminAuth, updatePaymentStatus);
router.get('/methods', getPaymentMethods);

// Refund routes
router.post('/refund', adminAuth, refundPayment);
router.get('/refund/status/:refundId', getRefundStatus);
router.get('/refund/customer/:customerId', customerAuth, getCustomerRefunds);
router.get('/refund/order/:orderId', getOrderRefunds);
router.get('/refund/eligibility/:orderId', checkRefundEligibility);

export default router;