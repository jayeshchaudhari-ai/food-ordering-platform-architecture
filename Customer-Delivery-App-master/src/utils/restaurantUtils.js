// Restaurant utility functions

// Default restaurant location (Jalgaon, Maharashtra)
const DEFAULT_RESTAURANT_LOCATION = {
  lat: 21.0071641,
  lng: 75.5636137
};

// Default restaurant name
const DEFAULT_RESTAURANT_NAME = "New Regal Palace";

// Default restaurant address
const DEFAULT_RESTAURANT_ADDRESS = {
  street: "Near New Bus Stand,infront of sp office, jalgaon",
  city: "Jalgaon",
  state: "Maharashtra",
  zipCode: "425001",
  country: "India"
};

/**
 * Calculate distance between two points using Haversine formula
 * @param {Object} point1 - First point with lat and lng
 * @param {Object} point2 - Second point with lat and lng
 * @returns {number} Distance in kilometers
 */
export const calculateDistance = (point1, point2) => {
  const R = 6371; // Earth's radius in kilometers
  const dLat = (point2.lat - point1.lat) * Math.PI / 180;
  const dLng = (point2.lng - point1.lng) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(point1.lat * Math.PI / 180) * Math.cos(point2.lat * Math.PI / 180) *
    Math.sin(dLng/2) * Math.sin(dLng/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
};

/**
 * Check if a location is within delivery zone
 * @param {Object} deliveryLocation - Delivery location with lat and lng
 * @param {Object} restaurantLocation - Restaurant location with lat and lng
 * @param {number} deliveryRadius - Delivery radius in kilometers
 * @returns {Object} Validation result with isWithinZone and distance
 */
export const validateDeliveryZone = (deliveryLocation, restaurantLocation = null, deliveryRadius = 6) => {
  try {
    const restaurantLoc = restaurantLocation || getRestaurantLocation();
    
    if (!deliveryLocation || !deliveryLocation.lat || !deliveryLocation.lng) {
      return {
        isWithinZone: false,
        distance: 0,
        message: 'Invalid delivery location provided'
      };
    }

    const distance = calculateDistance(restaurantLoc, deliveryLocation);
    const isWithinZone = distance <= deliveryRadius;

    return {
      isWithinZone,
      distance: Math.round(distance * 100) / 100, // Round to 2 decimal places
      message: isWithinZone 
        ? `Delivery available (${Math.round(distance * 100) / 100} km away)`
        : `Sorry, we do not deliver to this location. Please select a location within ${deliveryRadius} km of our restaurant.`
    };
  } catch (error) {
    console.error('Error validating delivery zone:', error);
    return {
      isWithinZone: false,
      distance: 0,
      message: 'Error validating delivery location'
    };
  }
};

/**
 * Get restaurant location from localStorage or return default
 * @returns {Object} Restaurant location with lat and lng
 */
export const getRestaurantLocation = () => {
  try {
    // Try to get from localStorage first
    const savedSettings = localStorage.getItem('restaurantSettings') || 
                         localStorage.getItem('sharedRestaurantSettings');
    
    if (savedSettings) {
      const settings = JSON.parse(savedSettings);
      if (settings.location && settings.location.lat && settings.location.lng) {
        return settings.location;
      }
    }
    
    // Return default location if no saved settings
    return DEFAULT_RESTAURANT_LOCATION;
  } catch (error) {
    console.error('Error getting restaurant location:', error);
    return DEFAULT_RESTAURANT_LOCATION;
  }
};

/**
 * Get restaurant name from localStorage or return default
 * @returns {string} Restaurant name
 */
export const getRestaurantName = () => {
  try {
    // Try to get from localStorage first
    const savedSettings = localStorage.getItem('restaurantSettings') || 
                         localStorage.getItem('sharedRestaurantSettings');
    
    if (savedSettings) {
      const settings = JSON.parse(savedSettings);
      if (settings.name) {
        return settings.name;
      }
    }
    
    // Return default name if no saved settings
    return DEFAULT_RESTAURANT_NAME;
  } catch (error) {
    console.error('Error getting restaurant name:', error);
    return DEFAULT_RESTAURANT_NAME;
  }
};

/**
 * Get restaurant address from localStorage or return default
 * @returns {Object} Restaurant address object
 */
export const getRestaurantAddress = () => {
  try {
    // Try to get from localStorage first
    const savedSettings = localStorage.getItem('restaurantSettings') || 
                         localStorage.getItem('sharedRestaurantSettings');
    
    if (savedSettings) {
      const settings = JSON.parse(savedSettings);
      if (settings.address) {
        return settings.address;
      }
    }
    
    // Return default address if no saved settings
    return DEFAULT_RESTAURANT_ADDRESS;
  } catch (error) {
    console.error('Error getting restaurant address:', error);
    return DEFAULT_RESTAURANT_ADDRESS;
  }
};

/**
 * Get restaurant delivery radius from localStorage or return default
 * @returns {number} Delivery radius in kilometers
 */
export const getRestaurantDeliveryRadius = () => {
  try {
    // Try to get from localStorage first
    const savedSettings = localStorage.getItem('restaurantSettings') || 
                         localStorage.getItem('sharedRestaurantSettings');
    
    if (savedSettings) {
      const settings = JSON.parse(savedSettings);
      if (settings.deliveryRadius) {
        return settings.deliveryRadius;
      }
    }
    
    // Return default delivery radius if no saved settings
    return 10;
  } catch (error) {
    console.error('Error getting restaurant delivery radius:', error);
    return 10;
  }
};

/**
 * Get full restaurant address as a string
 * @returns {string} Full restaurant address
 */
export const getFullRestaurantAddress = () => {
  const address = getRestaurantAddress();
  return `${address.street}, ${address.city}, ${address.state} ${address.zipCode}, ${address.country}`;
};

/**
 * Update restaurant settings in localStorage
 * @param {Object} settings - Restaurant settings object
 */
export const updateRestaurantSettings = (settings) => {
  try {
    localStorage.setItem('restaurantSettings', JSON.stringify(settings));
    localStorage.setItem('sharedRestaurantSettings', JSON.stringify(settings));
  } catch (error) {
    console.error('Error updating restaurant settings:', error);
  }
}; 

export async function fetchRestaurantStatus() {
  try {
    const res = await fetch('/api/restaurant-settings/status');
    if (res.ok) {
      const data = await res.json();
      return data.data;
    }
  } catch (e) {}
  return { available: true, message: '' };
} 