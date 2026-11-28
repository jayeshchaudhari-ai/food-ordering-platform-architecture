import api from './axiosConfig';

// API endpoints for restaurant settings
const API_BASE = '/restaurant-settings';

// Restaurant Settings API
export const restaurantSettingsApi = {
  // Get current restaurant settings
  getCurrentSettings: async () => {
    try {
      const response = await api.get(`${API_BASE}/current`);
      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to load settings',
        error
      };
    }
  },

  // Get settings by ID
  getSettingsById: async (id) => {
    try {
      const response = await api.get(`${API_BASE}/${id}`);
      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to load settings',
        error
      };
    }
  }
};

// Admin Restaurant Settings API (requires authentication)
export const adminRestaurantSettingsApi = {
  // Create new settings
  createSettings: async (settingsData) => {
    try {
      const response = await api.post(`${API_BASE}`, settingsData);
      return {
        success: true,
        data: response.data,
        message: 'Settings created successfully'
      };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to create settings',
        error
      };
    }
  },

  // Update settings
  updateSettings: async (settingsData) => {
    try {
      const response = await api.put(`${API_BASE}/update`, settingsData);
      return {
        success: true,
        data: response.data,
        message: 'Settings updated successfully'
      };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to update settings',
        error
      };
    }
  },

  // Update restaurant status
  updateStatus: async (statusData) => {
    try {
      const response = await api.patch(`${API_BASE}/status`, statusData);
      return {
        success: true,
        data: response.data,
        message: 'Status updated successfully'
      };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to update status',
        error
      };
    }
  },

  // Update outlet working status
  updateOutletStatus: async (outletStatusData) => {
    try {
      const response = await api.patch(`${API_BASE}/outlet-status`, outletStatusData);
      return {
        success: true,
        data: response.data,
        message: 'Outlet status updated successfully'
      };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to update outlet status',
        error
      };
    }
  },

  // Delete settings
  deleteSettings: async (id) => {
    try {
      await api.delete(`${API_BASE}/${id}`);
      return {
        success: true,
        message: 'Settings deleted successfully'
      };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to delete settings',
        error
      };
    }
  }
};

// Settings Utilities
export const settingsUtils = {
  // Get default settings structure
  getDefaultSettings: () => ({
    name: 'New Regal Palace',
    description: 'Feel The Regal Touch!',
    isOpen: true,
    isMaintenance: false,
    isHoliday: false,
    isOutletWorking: true,
    location: {
      lat: 22.7196,
      lng: 75.8577
    },
    address: {
      street: '123 Main Street',
      city: 'Indore',
      state: 'Madhya Pradesh',
      zipCode: '452001',
      country: 'India'
    },
    contact: {
      phone: '+91 8308881445',
      email: 'info@newregalpalace.com',
      website: 'https://newregalpalace.com'
    },
    timing: {
      isAuto: false,
      openTime: '09:00',
      closeTime: '22:00'
    },
    hours: {
      monday: '11:55 AM - 11:00 PM',
      tuesday: '11:55 AM - 11:00 PM',
      wednesday: '11:55 AM - 11:00 PM',
      thursday: '11:55 AM - 11:00 PM',
      friday: '11:55 AM - 11:00 PM',
      saturday: '11:55 AM - 11:00 PM',
      sunday: '11:55 AM - 11:00 PM'
    },
    deliverySettings: {
      deliveryRadius: 10, // km
      deliveryFee: 50,
      minimumOrder: 200,
      freeDeliveryThreshold: 500,
      deliveryTime: '30-45 minutes'
    },
    paymentSettings: {
      acceptCash: true,
      acceptCard: true,
      acceptUPI: true,
      acceptOnline: true
    }
  }),

  // Transform API data to frontend format
  transformToFrontendFormat: (apiData) => {
    if (!apiData) return settingsUtils.getDefaultSettings();

    return {
      name: apiData.name || 'New Regal Palace',
      description: apiData.description || 'Feel The Regal Touch!',
      isOpen: apiData.isOpen ?? true,
      isMaintenance: apiData.isMaintenance ?? false,
      isHoliday: apiData.isHoliday ?? false,
      isOutletWorking: apiData.isOutletWorking ?? true,
      location: apiData.location || { lat: 22.7196, lng: 75.8577 },
      address: {
        street: apiData.address?.street || '123 Main Street',
        city: apiData.address?.city || 'Indore',
        state: apiData.address?.state || 'Madhya Pradesh',
        zipCode: apiData.address?.zipCode || '452001',
        country: apiData.address?.country || 'India'
      },
      contact: {
        phone: apiData.contact?.phone || '+91 8308881445',
        email: apiData.contact?.email || 'info@newregalpalace.com',
        website: apiData.contact?.website || 'https://newregalpalace.com'
      },
      timing: apiData.timing || {
        isAuto: false,
        openTime: '09:00',
        closeTime: '22:00'
      },
      hours: apiData.hours || {
        monday: '11:55 AM - 11:00 PM',
        tuesday: '11:55 AM - 11:00 PM',
        wednesday: '11:55 AM - 11:00 PM',
        thursday: '11:55 AM - 11:00 PM',
        friday: '11:55 AM - 11:00 PM',
        saturday: '11:55 AM - 11:00 PM',
        sunday: '11:55 AM - 11:00 PM'
      },
      deliverySettings: apiData.deliverySettings || {
        deliveryRadius: 10,
        deliveryFee: 50,
        minimumOrder: 200,
        freeDeliveryThreshold: 500,
        deliveryTime: '30-45 minutes'
      },
      paymentSettings: apiData.paymentSettings || {
        acceptCash: true,
        acceptCard: true,
        acceptUPI: true,
        acceptOnline: true
      }
    };
  },

  // Transform frontend data to API format
  transformToApiFormat: (frontendData) => {
    return {
      name: frontendData.name,
      description: frontendData.description,
      isOpen: frontendData.isOpen,
      isMaintenance: frontendData.isMaintenance,
      isHoliday: frontendData.isHoliday,
      isOutletWorking: frontendData.isOutletWorking,
      location: frontendData.location,
      address: frontendData.address,
      contact: frontendData.contact,
      timing: frontendData.timing,
      hours: frontendData.hours,
      deliverySettings: frontendData.deliverySettings,
      paymentSettings: frontendData.paymentSettings
    };
  },

  // Validate settings data
  validateSettings: (data) => {
    const errors = [];

    if (!data.name || data.name.trim() === '') {
      errors.push('Restaurant name is required');
    }

    if (!data.address?.street || data.address.street.trim() === '') {
      errors.push('Street address is required');
    }

    if (!data.address?.city || data.address.city.trim() === '') {
      errors.push('City is required');
    }

    if (!data.contact?.phone || data.contact.phone.trim() === '') {
      errors.push('Phone number is required');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  },

  // Format hours for display
  formatHours: (hours) => {
    if (!hours) return 'Closed';
    if (hours.closed) return 'Closed';
    return `${hours.open} - ${hours.close}`;
  },

  // Get full address string
  getFullAddress: (address) => {
    if (!address) return '';
    return `${address.street}, ${address.city}, ${address.state} ${address.zipCode}, ${address.country}`;
  }
};

// Error Handler
export const errorHandler = {
  // Check if user is authenticated
  isAuthenticated: () => {
    const token = localStorage.getItem('adminToken');
    return !!token;
  },

  // Handle API errors
  handleApiError: (error) => {
    console.error('API Error:', error);

    if (error.response) {
      // Server responded with error status
      const status = error.response.status;
      const message = error.response.data?.message || 'Server error occurred';

      switch (status) {
        case 401:
          return 'Authentication required. Please log in as admin.';
        case 403:
          return 'Access denied. You do not have permission to perform this action.';
        case 404:
          return 'Settings not found.';
        case 422:
          return 'Invalid data provided. Please check your input.';
        case 500:
          return 'Server error. Please try again later.';
        default:
          return message;
      }
    } else if (error.request) {
      // Network error
      return 'Network error. Please check your internet connection.';
    } else {
      // Other error
      return error.message || 'An unexpected error occurred.';
    }
  },

  // Handle validation errors
  handleValidationError: (errors) => {
    if (Array.isArray(errors)) {
      return errors.join(', ');
    }
    return errors || 'Validation failed';
  },

  // Show error message
  showError: (message, duration = 5000) => {
    // This can be integrated with your notification system
    console.error('Error:', message);
    return message;
  },

  // Show success message
  showSuccess: (message, duration = 3000) => {
    // This can be integrated with your notification system
    // console.log('Success:', message);
    return message;
  }
};

export default {
  restaurantSettingsApi,
  adminRestaurantSettingsApi,
  settingsUtils,
  errorHandler
}; 