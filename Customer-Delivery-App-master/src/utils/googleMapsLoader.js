// Global Google Maps script loader
let googleMapsPromise = null;
let scriptElement = null;

export const loadGoogleMaps = (apiKey) => {
  // Return existing promise if already loading
  if (googleMapsPromise) {
    return googleMapsPromise;
  }

  // Check if Google Maps is already loaded
  if (window.google && window.google.maps) {
    return Promise.resolve(window.google.maps);
  }

  // Check if script is already in the DOM
  const existingScript = document.querySelector('script[src*="maps.googleapis.com"]');
  if (existingScript) {
    return new Promise((resolve, reject) => {
      const checkGoogleMaps = () => {
        if (window.google && window.google.maps) {
          resolve(window.google.maps);
        } else {
          setTimeout(checkGoogleMaps, 100);
        }
      };
      checkGoogleMaps();
    });
  }

  // Create new promise for loading
  googleMapsPromise = new Promise((resolve, reject) => {
    // Create script element
    scriptElement = document.createElement('script');
    scriptElement.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places,marker&loading=async`;
    scriptElement.async = true;
    scriptElement.defer = true;
    scriptElement.id = 'google-maps-script';

    // Set up event handlers
    scriptElement.onload = () => {
      // console.log('✅ Google Maps script loaded successfully');
      // Wait a bit for Google Maps to initialize
      setTimeout(() => {
        if (window.google && window.google.maps) {
          resolve(window.google.maps);
        } else {
          reject(new Error('Google Maps failed to initialize'));
        }
      }, 500);
    };

    scriptElement.onerror = () => {
      console.error('❌ Failed to load Google Maps script');
      reject(new Error('Failed to load Google Maps script'));
    };

    // Add script to DOM
    document.head.appendChild(scriptElement);
  });

  return googleMapsPromise;
};

export const unloadGoogleMaps = () => {
  if (scriptElement) {
    document.head.removeChild(scriptElement);
    scriptElement = null;
  }
  googleMapsPromise = null;
  if (window.google) {
    delete window.google;
  }
};

export const isGoogleMapsLoaded = () => {
  return !!(window.google && window.google.maps);
}; 