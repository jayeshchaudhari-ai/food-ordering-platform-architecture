import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const RiderSchema = new mongoose.Schema({
  name: { type: String, required: true },
  phone: { type: String, required: true, unique: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  vehicleNumber: { type: String },
  status: { type: String, enum: ['active', 'inactive'], default: 'active' },
  isBlocked: { type: Boolean, default: false },

  // Availability and Status Tracking
  isAvailable: { type: Boolean, default: false }, // Online/Available to accept orders
  riderStatus: { type: String, enum: ['offline', 'online', 'busy'], default: 'offline' }, // Current status
  currentLocation: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      default: [0, 0]
    }
  },

  // Rating and Performance
  rating: { type: Number, default: 5, min: 1, max: 5 },
  totalDeliveries: { type: Number, default: 0 },
  totalEarnings: { type: Number, default: 0 },
  acceptanceRate: { type: Number, default: 100, min: 0, max: 100 },

  // Current Active Order
  currentOrderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order',
    default: null
  },

  // Document Verification
  documentsVerified: { type: Boolean, default: false },
  licenseNumber: String,
  licenseExpiry: Date,

  lastOnlineTime: Date,
  lastLocationUpdate: Date,

  // Push Notifications
  pushNotificationToken: { type: String, default: null },

}, { timestamps: true, index: { 'currentLocation': '2dsphere' } });

// Hash password before saving
RiderSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

// Password comparison method
RiderSchema.methods.comparePassword = function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

export const Rider = mongoose.model('Rider', RiderSchema);