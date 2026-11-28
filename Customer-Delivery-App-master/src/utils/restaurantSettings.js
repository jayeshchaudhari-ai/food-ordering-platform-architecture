// Restaurant settings utility functions

// Default restaurant contact information
const DEFAULT_CONTACT = {
  phone: '+91 9876543210',
  email: 'info@newregalpalace.com',
  website: 'www.newregalpalace.com',
  whatsapp: '+91 9876543210',
  facebook: 'https://facebook.com/newregalpalace',
  instagram: 'https://instagram.com/newregalpalace'
};

// Default restaurant address
const DEFAULT_ADDRESS = {
  street: '123 Main Street',
  city: 'Jalgaon',
  state: 'Maharashtra',
  zipCode: '425001',
  country: 'India'
};

// Default restaurant hours
const DEFAULT_HOURS = {
  monday: '11:55 AM - 11:00 PM',
  tuesday: '11:55 AM - 11:00 PM',
  wednesday: '11:55 AM - 11:00 PM',
  thursday: '11:55 AM - 11:00 PM',
  friday: '11:55 AM - 11:00 PM',
  saturday: '11:55 AM - 11:00 PM',
  sunday: '11:55 AM - 11:00 PM'
};

/**
 * Get restaurant contact information
 * @returns {Object} Restaurant contact object
 */
export const getRestaurantContact = () => {
  try {
    const savedSettings = localStorage.getItem('restaurantSettings') || 
                         localStorage.getItem('sharedRestaurantSettings');
    
    if (savedSettings) {
      const settings = JSON.parse(savedSettings);
      if (settings.contact) {
        return settings.contact;
      }
    }
    
    return DEFAULT_CONTACT;
  } catch (error) {
    console.error('Error getting restaurant contact:', error);
    return DEFAULT_CONTACT;
  }
};

/**
 * Get restaurant address
 * @returns {Object} Restaurant address object
 */
export const getRestaurantAddress = () => {
  try {
    const savedSettings = localStorage.getItem('restaurantSettings') || 
                         localStorage.getItem('sharedRestaurantSettings');
    
    if (savedSettings) {
      const settings = JSON.parse(savedSettings);
      if (settings.address) {
        return settings.address;
      }
    }
    
    return DEFAULT_ADDRESS;
  } catch (error) {
    console.error('Error getting restaurant address:', error);
    return DEFAULT_ADDRESS;
  }
};

/**
 * Get restaurant hours
 * @returns {Object} Restaurant hours object
 */
export const getRestaurantHours = () => {
  try {
    const savedSettings = localStorage.getItem('restaurantSettings') || 
                         localStorage.getItem('sharedRestaurantSettings');
    
    if (savedSettings) {
      const settings = JSON.parse(savedSettings);
      if (settings.hours) {
        return settings.hours;
      }
    }
    
    return DEFAULT_HOURS;
  } catch (error) {
    console.error('Error getting restaurant hours:', error);
    return DEFAULT_HOURS;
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