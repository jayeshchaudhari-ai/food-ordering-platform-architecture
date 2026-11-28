import multer from 'multer';
import { CloudinaryStorage } from 'multer-storage-cloudinary';
import { v2 as cloudinary } from 'cloudinary';
import path from 'path';
import fs from 'fs';

// Cloudinary configuration
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

// Ensure uploads directory exists for fallback
const uploadsDir = 'uploads';
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir);
}

// Local storage for fallback (if Cloudinary fails)
let localFileStorage = multer.diskStorage({
    destination: (req, file, next) => {
        next(null, uploadsDir)
    },
    filename: (req, file, next) => {
        next(null, `${Date.now()}${path.extname(file.originalname)}`)
    }
});

// Check if Cloudinary credentials are available
const hasCloudinaryCredentials = process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET;

let uploader;

if (hasCloudinaryCredentials) {
    // Cloudinary storage configuration with optimized settings
    const cloudinaryStorage = new CloudinaryStorage({
        cloudinary: cloudinary,
        params: {
            folder: 'food-app-uploads',
            allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
            transformation: [
                { width: 600, height: 400, crop: 'limit' }, // Smaller max size for better performance
                { quality: 'auto:good' }, // Optimize quality
                { fetch_format: 'auto' }, // Auto-select best format
                { flags: 'progressive' }, // Progressive JPEG for better perceived performance
                { flags: 'force_strip' } // Remove metadata to reduce file size
            ],
            // Additional performance optimizations
            eager: [
                { width: 300, height: 200, crop: 'fill', quality: 'auto:good' }, // Thumbnail
                { width: 150, height: 100, crop: 'fill', quality: 'auto:low' }   // Small thumbnail
            ],
            eager_async: true,
            eager_notification_url: null
        }
    });

    uploader = multer({
        storage: cloudinaryStorage,
        limits: {
            fileSize: 5 * 1024 * 1024, // 5MB limit
            files: 3 // Allow up to 3 files for reviews
        },
        fileFilter: (req, file, cb) => {
            // Check file type
            if (file.mimetype.startsWith('image/')) {
                cb(null, true);
            } else {
                cb(new Error('Only image files are allowed'), false);
            }
        }
    });
    // console.log('✅ Using Cloudinary storage with optimizations');
} else {
    // Fallback to local storage
    uploader = multer({
        storage: localFileStorage,
        limits: {
            fileSize: 5 * 1024 * 1024, // 5MB limit
            files: 3 // Allow up to 3 files for reviews
        },
        fileFilter: (req, file, cb) => {
            // Check file type
            if (file.mimetype.startsWith('image/')) {
                cb(null, true);
            } else {
                cb(new Error('Only image files are allowed'), false);
            }
        }
    });
    // console.log('⚠️ Cloudinary credentials not found, using local storage');
}

// Export cloudinary instance for direct usage
export { cloudinary, uploader };
export const upload = uploader; // Alias for compatibility
