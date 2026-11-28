import { RestaurantSettings } from '../models/RestaurantSettingsSchema.js';
import { RealTimeTracking } from '../models/RealTimeTrackingSchema.js';
import { Admin } from '../models/AdminSchema.js';

// Helper to check and apply auto timing
const checkAndApplyTiming = async (settings) => {
  if (!settings.timing || !settings.timing.isAuto) return settings;

  const now = new Date();
  // Force Asia/Kolkata timezone
  const timeString = now.toLocaleTimeString('en-US', { timeZone: 'Asia/Kolkata', hour12: false });
  const [currentHours, currentMinutes] = timeString.split(':').map(Number);
  const currentTime = currentHours * 60 + currentMinutes;

  const [openH, openM] = settings.timing.openTime.split(':').map(Number);
  const [closeH, closeM] = settings.timing.closeTime.split(':').map(Number);

  const openTime = openH * 60 + openM;
  const closeTime = closeH * 60 + closeM;

  let shouldBeOpen = false;

  // Handle overnight timings (e.g. 22:00 to 02:00)
  if (closeTime < openTime) {
    shouldBeOpen = currentTime >= openTime || currentTime < closeTime;
  } else {
    shouldBeOpen = currentTime >= openTime && currentTime < closeTime;
  }

  console.log(`[Timing Debug] IST: ${currentHours}:${currentMinutes} (${currentTime}), Open: ${openTime}, Close: ${closeTime}, IsAuto: ${settings.timing.isAuto}, ShouldOpen: ${shouldBeOpen}`);

  // Only update if status needs to change
  if (settings.isOpen !== shouldBeOpen) {
    console.log(`Auto-switching restaurant to ${shouldBeOpen ? 'OPEN' : 'CLOSED'} (Time: ${currentHours}:${currentMinutes})`);
    settings.isOpen = shouldBeOpen;
    settings.updatedBy = settings.updatedBy || settings._id; // Fallback if no admin stored
    await settings.save();

    // Log the auto-switch event
    try {
      await RealTimeTracking.createEvent({
        type: 'restaurant_status',
        event: shouldBeOpen ? 'restaurant_opened' : 'restaurant_closed',
        entityId: settings._id,
        entityType: 'RestaurantSettings',
        data: {
          isOpen: shouldBeOpen,
          reason: 'auto_timing',
          time: `${currentHours}:${currentMinutes}`
        },
        userType: 'System'
      });
    } catch (err) {
      console.error('Failed to log auto-switch event:', err);
    }
  }

  return settings;
};

// Get current restaurant settings
export const getCurrentSettings = async (req, res) => {
  try {
    let settings = await RestaurantSettings.getCurrentSettings();
    if (!settings) {
      return res.status(404).json({ success: false, message: 'No restaurant settings found' });
    }

    // Check timing before returning
    settings = await checkAndApplyTiming(settings);

    // This should return the full settings object, not just status
    const status = settings.getStatus();
    const fullAddress = settings.getFullAddress();
    res.status(200).json({
      success: true,
      data: {
        ...settings.toObject(),
        status,
        fullAddress
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Internal server error', error: error.message });
  }
};

// Get restaurant settings by version
export const getSettingsByVersion = async (req, res) => {
  try {
    const { version } = req.params;
    const settings = await RestaurantSettings.getSettingsByVersion(parseInt(version));

    if (!settings) {
      return res.status(404).json({
        success: false,
        message: 'Settings version not found'
      });
    }

    const status = settings.getStatus();
    const fullAddress = settings.getFullAddress();

    res.status(200).json({
      success: true,
      data: {
        ...settings.toObject(),
        status,
        fullAddress
      }
    });
  } catch (error) {
    console.error('Error getting settings by version:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Create or update restaurant settings
export const updateSettings = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const updateData = req.body;

    // Validate required fields
    const requiredFields = ['name', 'address', 'location', 'contact'];
    for (const field of requiredFields) {
      if (!updateData[field]) {
        return res.status(400).json({
          success: false,
          message: `${field} is required`
        });
      }
    }

    // Get current settings
    let currentSettings = await RestaurantSettings.getCurrentSettings();

    if (currentSettings) {
      // Update existing settings
      Object.assign(currentSettings, updateData);
      currentSettings.updatedBy = adminId;
      await currentSettings.save();
    } else {
      // Create new settings
      currentSettings = new RestaurantSettings({
        ...updateData,
        updatedBy: adminId
      });
      await currentSettings.save();
    }

    // Create tracking event
    await RealTimeTracking.createEvent({
      type: 'restaurant_status',
      event: 'settings_updated',
      entityId: currentSettings._id,
      entityType: 'RestaurantSettings',
      data: {
        previousVersion: currentSettings.version - 1,
        newVersion: currentSettings.version,
        changes: updateData
      },
      userId: adminId,
      userType: 'Admin',
      metadata: {
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      }
    });

    // Check timing before returning
    await checkAndApplyTiming(currentSettings); // Apply timing logic immediately

    // Refresh status after timing check
    const status = currentSettings.getStatus();
    const fullAddress = currentSettings.getFullAddress();

    res.status(200).json({
      success: true,
      message: 'Restaurant settings updated successfully',
      data: {
        ...currentSettings.toObject(),
        status,
        fullAddress
      }
    });
  } catch (error) {
    console.error('Error updating restaurant settings:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Update restaurant status (open/closed)
export const updateStatus = async (req, res) => {
  try {
    const adminId = req.admin._id;
    const { isOpen } = req.body;

    const currentSettings = await RestaurantSettings.getCurrentSettings();
    if (!currentSettings) {
      return res.status(404).json({
        success: false,
        message: 'No restaurant settings found'
      });
    }

    // Only update isOpen if present
    if (typeof isOpen === 'boolean') {
      currentSettings.isOpen = isOpen;

      // Manual control overrides auto-timing
      if (currentSettings.timing && currentSettings.timing.isAuto) {
        currentSettings.timing.isAuto = false;
      }
    }

    currentSettings.updatedBy = adminId;
    await currentSettings.save();

    // Create tracking event
    await RealTimeTracking.createEvent({
      type: 'restaurant_status',
      event: isOpen === false ? 'restaurant_closed' : 'restaurant_opened',
      entityId: currentSettings._id,
      entityType: 'RestaurantSettings',
      data: {
        isOpen: currentSettings.isOpen,
        status: currentSettings.getStatus()
      },
      userId: adminId,
      userType: 'Admin',
      metadata: {
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      }
    });

    const status = currentSettings.getStatus();
    res.status(200).json({
      success: true,
      message: 'Restaurant status updated successfully',
      data: {
        status,
        isOpen: currentSettings.isOpen,
        version: currentSettings.version
      }
    });
  } catch (error) {
    console.error('Error updating restaurant status:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Get restaurant status
export const getStatus = async (req, res) => {
  try {
    let settings = await RestaurantSettings.getCurrentSettings();

    if (!settings) {
      return res.status(404).json({
        success: false,
        message: 'No restaurant settings found'
      });
    }

    // Check timing before returning
    settings = await checkAndApplyTiming(settings);

    const status = settings.getStatus();

    res.status(200).json({
      success: true,
      data: {
        status,
        isOpen: settings.isOpen,
        version: settings.version,
        lastUpdated: settings.lastUpdated
      }
    });
  } catch (error) {
    console.error('Error getting restaurant status:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Get settings history
export const getSettingsHistory = async (req, res) => {
  try {
    const { limit = 10, page = 1 } = req.query;
    const skip = (page - 1) * limit;

    const settings = await RestaurantSettings.find()
      .sort({ version: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .populate('updatedBy', 'username email');

    const total = await RestaurantSettings.countDocuments();

    res.status(200).json({
      success: true,
      data: {
        settings: settings.map(setting => ({
          version: setting.version,
          lastUpdated: setting.lastUpdated,
          updatedBy: setting.updatedBy,
          changes: {
            name: setting.name,
            isOpen: setting.isOpen,
            deliveryRadius: setting.deliveryRadius
          }
        })),
        pagination: {
          current: parseInt(page),
          total: Math.ceil(total / limit),
          hasNext: skip + settings.length < total,
          hasPrev: page > 1
        }
      }
    });
  } catch (error) {
    console.error('Error getting settings history:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Get real-time tracking events
export const getTrackingEvents = async (req, res) => {
  try {
    const { type, limit = 50, entityId, entityType } = req.query;

    let query = { isArchived: false };

    if (type) query.type = type;
    if (entityId) query.entityId = entityId;
    if (entityType) query.entityType = entityType;

    const events = await RealTimeTracking.find(query)
      .sort({ timestamp: -1 })
      .limit(parseInt(limit))
      .populate('userId', 'name email phone username');

    res.status(200).json({
      success: true,
      data: events
    });
  } catch (error) {
    console.error('Error getting tracking events:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Get restaurant analytics
export const getAnalytics = async (req, res) => {
  try {
    const { days = 7 } = req.query;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));

    // Get settings changes
    const settingsChanges = await RestaurantSettings.countDocuments({
      lastUpdated: { $gte: startDate }
    });

    // Get tracking events by type
    const eventStats = await RealTimeTracking.aggregate([
      {
        $match: {
          timestamp: { $gte: startDate },
          isArchived: false
        }
      },
      {
        $group: {
          _id: '$type',
          count: { $sum: 1 },
          events: { $push: '$event' }
        }
      }
    ]);

    // Get restaurant status over time
    const statusHistory = await RestaurantSettings.find({
      lastUpdated: { $gte: startDate }
    })
      .sort({ lastUpdated: 1 })
      .select('isOpen lastUpdated version');

    res.status(200).json({
      success: true,
      data: {
        period: `${days} days`,
        settingsChanges,
        eventStats,
        statusHistory,
        currentStatus: await RestaurantSettings.getCurrentSettings().then(s => s?.getStatus())
      }
    });
  } catch (error) {
    console.error('Error getting analytics:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Reset restaurant settings to defaults
export const resetSettings = async (req, res) => {
  try {
    const adminId = req.admin._id;

    const currentSettings = await RestaurantSettings.getCurrentSettings();

    if (!currentSettings) {
      return res.status(404).json({
        success: false,
        message: 'No restaurant settings found to reset'
      });
    }

    // Create tracking event before reset
    await RealTimeTracking.createEvent({
      type: 'restaurant_status',
      event: 'settings_updated',
      entityId: currentSettings._id,
      entityType: 'RestaurantSettings',
      data: {
        action: 'reset_to_defaults',
        previousSettings: {
          name: currentSettings.name,
          isOpen: currentSettings.isOpen,
          deliveryRadius: currentSettings.deliveryRadius
        }
      },
      userId: adminId,
      userType: 'Admin',
      metadata: {
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      }
    });

    // Reset to defaults
    currentSettings.name = 'New Regal Palace';
    currentSettings.isOpen = true;
    currentSettings.deliveryRadius = 10;
    currentSettings.updatedBy = adminId;

    await currentSettings.save();

    const status = currentSettings.getStatus();

    res.status(200).json({
      success: true,
      message: 'Restaurant settings reset to defaults successfully',
      data: {
        ...currentSettings.toObject(),
        status
      }
    });
  } catch (error) {
    console.error('Error resetting settings:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Add this endpoint at the end of the file (or in the router if not present)
export const getRestaurantStatus = async (req, res) => {
  try {
    const settings = await RestaurantSettings.getCurrentSettings();
    if (!settings) {
      return res.status(503).json({ success: false, message: 'Settings not found' });
    }
    // Lazy update: check timing when status is requested
    await checkAndApplyTiming(settings);

    return res.status(200).json({ success: true, data: settings.getStatus() });
  } catch (e) {
    return res.status(500).json({ success: false, message: 'Error fetching status' });
  }
}; 