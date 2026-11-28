import express from 'express';
import { getAllBanners, getActiveBanners, addBanner, updateBanner, deleteBanner } from '../controller/BannerController.js';
import { upload } from '../middleware/multerUpload.js';
import { adminAuth } from '../middleware/adminAuth.js';

const router = express.Router();

// Get all banners (admin)
router.get('/', adminAuth, getAllBanners);

// Get active banners (customer)
router.get('/active', getActiveBanners);

// Add a new banner
router.post('/', adminAuth, upload.single('banner'), addBanner);

// Update a banner
router.put('/:id', adminAuth, upload.single('banner'), updateBanner);

// Delete a banner
router.delete('/:id', adminAuth, deleteBanner);

export const BannerRoutes = router; 