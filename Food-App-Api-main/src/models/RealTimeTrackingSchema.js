import mongoose from "mongoose";

const RealTimeTrackingSchema = new mongoose.Schema({
  // Tracking Type
  type: {
    type: String,
    required: true,
    enum: ['order', 'restaurant_status', 'dish_update', 'customer_activity', 'system_event'],
    index: true
  },
  
  // Event Details
  event: {
    type: String,
    required: true,
    enum: [
      // Order Events
      'order_placed', 'order_confirmed', 'order_preparing', 'order_ready', 'order_delivered', 'order_cancelled',
      // Restaurant Events
      'restaurant_opened', 'restaurant_closed', 'maintenance_mode', 'holiday_mode',
      // Dish Events
      'dish_added', 'dish_updated', 'dish_removed', 'dish_availability_changed',
      // Customer Events
      'customer_registered', 'customer_login', 'customer_order', 'customer_review',
      // System Events
      'settings_updated', 'backup_created', 'system_maintenance', 'api_error'
    ]
  },
  
  // Entity Information
  entityId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    index: true
  },
  
  entityType: {
    type: String,
    required: true,
    enum: ['Order', 'RestaurantSettings', 'Dish', 'Customer', 'Admin', 'System']
  },
  
  // Event Data
  data: {
    type: mongoose.Schema.Types.Mixed,
    required: true
  },
  
  // User Information
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    refPath: 'userType',
    required: true
  },
  
  userType: {
    type: String,
    required: true,
    enum: ['Customer', 'Admin']
  },
  
  // Location Information (for order tracking)
  location: {
    lat: Number,
    lng: Number,
    address: String
  },
  
  // Timestamp Information
  timestamp: {
    type: Date,
    default: Date.now,
    index: true
  },
  
  // Priority Level
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium'
  },
  
  // Status
  status: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'failed', 'cancelled'],
    default: 'completed'
  },
  
  // Metadata
  metadata: {
    ipAddress: String,
    userAgent: String,
    sessionId: String,
    deviceType: String,
    appVersion: String
  },
  
  // Real-time flags
  isRealTime: {
    type: Boolean,
    default: true
  },
  
  isNotified: {
    type: Boolean,
    default: false
  },
  
  // Cleanup flag
  isArchived: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Indexes for efficient queries
RealTimeTrackingSchema.index({ type: 1, event: 1, timestamp: -1 });
RealTimeTrackingSchema.index({ entityId: 1, entityType: 1, timestamp: -1 });
RealTimeTrackingSchema.index({ userId: 1, userType: 1, timestamp: -1 });
RealTimeTrackingSchema.index({ isRealTime: 1, isNotified: 1 });
RealTimeTrackingSchema.index({ createdAt: 1 }, { expireAfterSeconds: 7776000 }); // 90 days TTL

// Pre-save middleware
RealTimeTrackingSchema.pre('save', function(next) {
  // Set priority based on event type
  if (this.event.includes('critical') || this.event.includes('error')) {
    this.priority = 'critical';
  } else if (this.event.includes('order_')) {
    this.priority = 'high';
  } else if (this.event.includes('restaurant_')) {
    this.priority = 'medium';
  } else {
    this.priority = 'low';
  }
  
  next();
});

// Static methods for querying
RealTimeTrackingSchema.statics.getRecentEvents = function(limit = 50) {
  return this.find({ isArchived: false })
    .sort({ timestamp: -1 })
    .limit(limit)
    .populate('userId', 'name email phone');
};

RealTimeTrackingSchema.statics.getEventsByType = function(type, limit = 50) {
  return this.find({ type, isArchived: false })
    .sort({ timestamp: -1 })
    .limit(limit)
    .populate('userId', 'name email phone');
};

RealTimeTrackingSchema.statics.getEventsByEntity = function(entityId, entityType, limit = 50) {
  return this.find({ entityId, entityType, isArchived: false })
    .sort({ timestamp: -1 })
    .limit(limit)
    .populate('userId', 'name email phone');
};

RealTimeTrackingSchema.statics.getUnnotifiedEvents = function() {
  return this.find({ isRealTime: true, isNotified: false })
    .sort({ timestamp: -1 })
    .populate('userId', 'name email phone');
};

// Instance methods
RealTimeTrackingSchema.methods.markAsNotified = function() {
  this.isNotified = true;
  return this.save();
};

RealTimeTrackingSchema.methods.archive = function() {
  this.isArchived = true;
  return this.save();
};

// Create tracking event helper
RealTimeTrackingSchema.statics.createEvent = function({
  type,
  event,
  entityId,
  entityType,
  data,
  userId,
  userType,
  location = null,
  metadata = {}
}) {
  return this.create({
    type,
    event,
    entityId,
    entityType,
    data,
    userId,
    userType,
    location,
    metadata
  });
};

export const RealTimeTracking = mongoose.model('RealTimeTracking', RealTimeTrackingSchema); 