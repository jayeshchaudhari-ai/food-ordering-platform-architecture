import express from 'express';
import {
  getAllPromocodes,
  getPromocodeById,
  createPromocode,
  updatePromocode,
  deletePromocode,
  validateCoupon,
  applyCoupon,
  getPromocodeStats,
  getPublicPromocodes
} from '../controller/PromocodeController.js';
import { adminAuth } from '../middleware/adminAuth.js';

const router = express.Router();

// Admin routes
router.get('/admin', adminAuth, getAllPromocodes);
router.get('/admin/stats', adminAuth, getPromocodeStats);
router.get('/admin/:id', adminAuth, getPromocodeById);
router.post('/admin', adminAuth, createPromocode);
router.put('/admin/:id', adminAuth, updatePromocode);
router.delete('/admin/:id', adminAuth, deletePromocode);

// Public routes
router.get('/public', getPublicPromocodes);
router.post('/validate', validateCoupon);
router.post('/apply', applyCoupon);

export default router; 