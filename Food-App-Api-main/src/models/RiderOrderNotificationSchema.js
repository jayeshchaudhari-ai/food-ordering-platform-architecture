import mongoose from 'mongoose';

const RiderOrderNotificationSchema = new mongoose.Schema({
  orderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order',
    required: true
  },
  
  // Order details summary
  orderDetails: {
    customerId: mongoose.Schema.Types.ObjectId,
    customerName: String,
    customerPhone: String,
    shortAddress: String, // Brief address like "Main St, Apt 502"
    fullAddress: String,
    deliveryCoordinates: {
      lat: Number,
      lng: Number
    },
    estimatedPayout: Number, // Delivery charge + incentives
    deliveryCharge: Number,
    estimatedDeliveryDuration: Number, // in minutes
    restaurantLocation: {
      lat: Number,
      lng: Number
    },
    restaurantName: String,
    pickupDistance: Number, // in km
    deliveryDistance: Number, // in km
    itemCount: Number,
    totalAmount: Number
  },
  
  // Notification status
  status: {
    type: String,
    enum: ['pending', 'notified', 'accepted', 'rejected', 'expired'],
    default: 'pending'
  },
  
  // Riders who were notified
  notifiedRiders: [{
    riderId: mongoose.Schema.Types.ObjectId,
    notifiedAt: Date,
    viewed: { type: Boolean, default: false },
    viewedAt: Date,
    actionTaken: { type: String, enum: ['accepted', 'rejected', 'none'], default: 'none' },
    actionTakenAt: Date
  }],
  
  // Accepted rider
  acceptedRiderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Rider',
    default: null
  },
  acceptedAt: Date,
  
  // Notification expiry
  expiresAt: Date, // Auto expires if not accepted
  notificationDuration: { type: Number, default: 120 }, // in seconds, default 2 minutes
  
  // Creation timestamp
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
}, { timestamps: true });

// TTL index to auto-delete expired notifications
RiderOrderNotificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const RiderOrderNotification = mongoose.model('RiderOrderNotification', RiderOrderNotificationSchema);
