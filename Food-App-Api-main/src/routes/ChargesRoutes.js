import express from 'express';
import { getCharges, updateCharges, calculateCharges } from '../controller/ChargesController.js';
import { adminAuth } from '../middleware/adminAuth.js';

const router = express.Router();

// Get charges configuration
router.get('/', getCharges);

// Update charges configuration
router.post('/', adminAuth, updateCharges);

// Calculate charges for an order
router.post('/calculate', calculateCharges);

export default router; 