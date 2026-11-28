import React, { useState, useEffect, useRef } from 'react';
import { 
  getOptimizedImageUrl, 
  getPlaceholderUrl, 
  handleImageError,
  preloadImage 
} from '../utils/imageUtils';

const OptimizedImage = ({
  src,
  alt = '',
  className = '',
  useCase = 'preview',
  lazy = true,
  placeholder = true,
  onLoad,
  onError,
  style = {},
  ...props
}) => {
  const [imageSrc, setImageSrc] = useState(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const imgRef = useRef(null);
  const observerRef = useRef(null);

  // Get optimized image URL
  const optimizedSrc = getOptimizedImageUrl(src, useCase);
  const placeholderSrc = placeholder ? getPlaceholderUrl(src) : null;

  useEffect(() => {
    if (!src) {
      setHasError(true);
      setIsLoading(false);
      return;
    }

    // If not lazy loading, load immediately
    if (!lazy) {
      loadImage();
      return;
    }

    // Set up intersection observer for lazy loading
    if (imgRef.current) {
      observerRef.current = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              loadImage();
              observerRef.current?.unobserve(entry.target);
            }
          });
        },
        {
          rootMargin: '50px', // Start loading 50px before image comes into view
          threshold: 0.1
        }
      );

      observerRef.current.observe(imgRef.current);
    }

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, [src, lazy]);

  const loadImage = async () => {
    if (!optimizedSrc) {
      setHasError(true);
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      
      // Preload the image
      await preloadImage(optimizedSrc);
      
      setImageSrc(optimizedSrc);
      setIsLoaded(true);
      setIsLoading(false);
      
      if (onLoad) {
        onLoad();
      }
    } catch (error) {
      console.error('Failed to load image:', error);
      setHasError(true);
      setIsLoading(false);
      
      if (onError) {
        onError(error);
      }
    }
  };

  const handleImageLoad = () => {
    setIsLoaded(true);
    setIsLoading(false);
    if (onLoad) onLoad();
  };

  const handleImageError = (e) => {
    setHasError(true);
    setIsLoading(false);
    handleImageError(e, src, '/placeholder-dish.jpg');
    if (onError) onError(e);
  };

  // Show placeholder while loading
  if (isLoading && placeholder && placeholderSrc) {
    return (
      <div 
        ref={imgRef}
        className={`optimized-image-container ${className}`}
        style={{
          ...style,
          backgroundImage: `url(${placeholderSrc})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          filter: 'blur(10px)',
          opacity: 0.7
        }}
      >
        <div className="loading-spinner" />
      </div>
    );
  }

  // Show error state
  if (hasError) {
    return (
      <div 
        className={`optimized-image-error ${className}`}
        style={{
          ...style,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#f5f5f5',
          color: '#999',
          fontSize: '14px'
        }}
      >
        <span>Image not available</span>
      </div>
    );
  }

  return (
    <img
      ref={imgRef}
      src={imageSrc || placeholderSrc}
      alt={alt}
      className={`optimized-image ${className} ${isLoaded ? 'loaded' : 'loading'}`}
      style={{
        ...style,
        opacity: isLoaded ? 1 : 0.7,
        transition: 'opacity 0.3s ease-in-out'
      }}
      onLoad={handleImageLoad}
      onError={handleImageError}
      loading={lazy ? 'lazy' : 'eager'}
      {...props}
    />
  );
};

export default OptimizedImage; 