import { API_BASE_URL } from '../config';

/**
 * Get the correct image URL for a given image path
 * @param {string} imagePath - The image path from the database
 * @returns {string} - The complete image URL
 */
export const getImageUrl = (imagePath) => {
  if (!imagePath) return null;

  // If it's already a full URL, return as is
  if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
    return imagePath;
  }

  // For relative paths, construct the full URL using the API base URL
  const baseUrl = API_BASE_URL.replace('/api', '');
  return `${baseUrl}/${imagePath}`;
};

/**
 * Get a fallback image URL if the primary one fails
 * @param {string} imagePath - The image path from the database
 * @returns {string} - The fallback image URL
 */
export const getFallbackImageUrl = (imagePath) => {
  if (!imagePath) return '/placeholder-dish.jpg';

  // If it's already a full URL, return as is
  if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
    return imagePath;
  }

  // Try different base URLs as fallbacks
  const baseUrls = [
    'https://food-app-api-1.onrender.com',
    API_BASE_URL.replace('/api', ''),
  ];

  // Return the first one as default fallback
  return `${baseUrls[0]}/${imagePath}`;
};

/**
 * Handle image load error with logging
 * @param {Event} e - The error event
 * @param {string} imagePath - The original image path
 * @param {string} fallbackUrl - The fallback URL to use
 */
export const handleImageError = (e, imagePath, fallbackUrl = '/placeholder-dish.jpg') => {
  // console.log('Image failed to load:', imagePath);
  // console.log('Attempted URL:', e.target.src);
  e.target.src = fallbackUrl;
};

/**
 * Optimize Cloudinary image URL with transformations for better performance
 * @param {string} imageUrl - The original image URL
 * @param {Object} options - Transformation options
 * @returns {string} - Optimized image URL
 */
export const optimizeImageUrl = (imageUrl, options = {}) => {
  if (!imageUrl) return null;

  const fullUrl = getImageUrl(imageUrl);

  // If it's a Cloudinary URL, add transformations
  if (fullUrl.includes('cloudinary.com')) {
    const {
      width = 300,
      height = 200,
      quality = 'auto:low',
      crop = 'fill',
      format = 'auto',
      fetch_format = 'auto'
    } = options;

    // Add performance optimizations
    const transformations = [
      `w_${width}`,
      `h_${height}`,
      `c_${crop}`,
      `q_${quality}`,
      `f_${format}`,
      `fl_progressive`, // Progressive JPEG for better perceived performance
      `fl_force_strip`, // Remove metadata to reduce file size
      `fl_attachment` // Prevent download dialog
    ];

    return fullUrl.replace('/upload/', `/upload/${transformations.join(',')}/`);
  }

  // Return original URL for non-Cloudinary images
  return fullUrl;
};

/**
 * Get optimized image URL for different use cases
 * @param {string} imageUrl - The original image URL
 * @param {string} useCase - The use case (thumbnail, preview, full, banner)
 * @returns {string} - Optimized image URL
 */
export const getOptimizedImageUrl = (imageUrl, useCase = 'preview') => {
  if (!imageUrl) return null;

  const optimizationConfigs = {
    thumbnail: { width: 150, height: 100, quality: 'auto:low' },
    preview: { width: 300, height: 200, quality: 'auto:good' },
    full: { width: 600, height: 400, quality: 'auto:good' },
    banner: { width: 800, height: 300, quality: 'auto:good' },
    dish: { width: 250, height: 180, quality: 'auto:good' }
  };

  const config = optimizationConfigs[useCase] || optimizationConfigs.preview;
  return optimizeImageUrl(imageUrl, config);
};

/**
 * Create a low-quality placeholder URL for progressive loading
 * @param {string} imageUrl - The original image URL
 * @returns {string} - Placeholder URL
 */
export const getPlaceholderUrl = (imageUrl) => {
  if (!imageUrl) return null;
  
  const fullUrl = getImageUrl(imageUrl);

  if (fullUrl.includes('cloudinary.com')) {
    return fullUrl.replace('/upload/', '/upload/w_50,h_30,q_10,blur_1000/');
  }

  return fullUrl;
};

/**
 * Check if image is already cached
 * @param {string} imageUrl - The image URL
 * @returns {boolean} - Whether the image is cached
 */
export const isImageCached = (imageUrl) => {
  if (!imageUrl) return false;

  try {
    const img = new Image();
    img.src = imageUrl;
    return img.complete;
  } catch (error) {
    return false;
  }
};

/**
 * Preload image for better performance
 * @param {string} imageUrl - The image URL to preload
 * @returns {Promise} - Promise that resolves when image is loaded
 */
export const preloadImage = (imageUrl) => {
  return new Promise((resolve, reject) => {
    if (!imageUrl) {
      reject(new Error('No image URL provided'));
      return;
    }

    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image: ${imageUrl}`));
    img.src = imageUrl;
  });
};

/**
 * Get responsive image URLs for different screen sizes
 * @param {string} imageUrl - The original image URL
 * @returns {Object} - Object with URLs for different screen sizes
 */
export const getResponsiveImageUrls = (imageUrl) => {
  if (!imageUrl) return null;

  if (imageUrl.includes('cloudinary.com')) {
    return {
      mobile: imageUrl.replace('/upload/', '/upload/w_300,h_200,q_auto:good/'),
      tablet: imageUrl.replace('/upload/', '/upload/w_500,h_350,q_auto:good/'),
      desktop: imageUrl.replace('/upload/', '/upload/w_800,h_600,q_auto:good/'),
      original: imageUrl
    };
  }

  return { original: imageUrl };
}; 