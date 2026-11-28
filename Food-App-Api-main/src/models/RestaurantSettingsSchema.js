import mongoose from 'mongoose';
import crypto from 'crypto';

// Sub-schemas
const OperatingHoursSchema = new mongoose.Schema({
  monday: { type: String, },
  tuesday: { type: String, },
  wednesday: { type: String, },
  thursday: { type: String, },
  friday: { type: String, },
  saturday: { type: String, },
  sunday: { type: String, },
}, { _id: false });

const AddressSchema = new mongoose.Schema({
  street: { type: String, required: [true, 'Street address is required'], trim: true },
  city: { type: String, required: [true, 'City is required'], trim: true },
  state: { type: String, required: [true, 'State is required'], trim: true },
  zipCode: { type: String, required: [true, 'ZIP code is required'], trim: true },
  country: { type: String, required: [true, 'Country is required'], trim: true, default: 'India' },
}, { _id: false });

const ContactSchema = new mongoose.Schema({
  phone: { type: String, required: [true, 'Phone number is required'], trim: true },
  email: { type: String, required: [true, 'Email is required'], trim: true, lowercase: true },
  website: { type: String, trim: true },
  whatsapp: { type: String, trim: true },
  facebook: { type: String, trim: true },
  instagram: { type: String, trim: true },
}, { _id: false });

const LocationSchema = new mongoose.Schema({
  lat: { type: Number, required: [true, 'Latitude is required'] },
  lng: { type: Number, required: [true, 'Longitude is required'] },
}, { _id: false });

const MessagesSchema = new mongoose.Schema({
  closed: { type: String, default: 'Sorry, we are currently closed. Please check our operating hours.' },
  maintenance: { type: String, default: 'We are currently under maintenance. Please try again later.' },
  holiday: { type: String, default: 'We are closed for the holiday. We will reopen soon.' },
  delivery: { type: String, default: 'Free delivery on orders above ₹200' },
  outsideDeliveryZone: { type: String, default: 'Sorry, we do not deliver to this location. Please select a location within our delivery zone.' },
}, { _id: false });

const RestaurantSettingsSchema = new mongoose.Schema({
  // Basic Information
  name: { type: String, required: [true, 'Restaurant name is required'], trim: true, default: 'New Regal Palace' },

  // Status and Availability
  isOpen: { type: Boolean, default: true },

  // Location and Address
  address: { type: AddressSchema, required: true },
  location: { type: LocationSchema, required: true },

  // Contact Information
  contact: { type: ContactSchema, required: true },

  // Business Settings
  deliveryRadius: {
    type: Number, default: 8, min: [1, 'Delivery radius must be at least 1 km'],
    max: [50, 'Delivery radius cannot exceed 50 km']
  },

  // Automated Timing
  timing: {
    isAuto: { type: Boolean, default: false },
    openTime: { type: String, default: '09:00' }, // HH:mm format
    closeTime: { type: String, default: '22:00' }  // HH:mm format
  },

  // Messages and Notifications
  messages: { type: MessagesSchema, default: {} },

  // Real-time Tracking
  lastUpdated: { type: Date, default: Date.now },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', required: true },

  // Version tracking for real-time updates
  version: { type: Number, default: 1 },

  // Settings metadata
  settingsHash: { type: String, default: '' }
}, { timestamps: true });

// Indexes
RestaurantSettingsSchema.index({ location: '2dsphere' });
RestaurantSettingsSchema.index({ isOpen: 1 });
RestaurantSettingsSchema.index({ lastUpdated: -1 });
RestaurantSettingsSchema.index({ version: -1 });

// Pre-save middleware
RestaurantSettingsSchema.pre('save', function (next) {
  if (!this.isNew) this.version += 1; // Only increment on update, not on creation
  this.lastUpdated = new Date();
  // Recursively stringify address and subdocs for hashing (avoid circular refs!)
  const forHash = {
    name: this.name,
    isOpen: this.isOpen,
    address: this.address,
    location: this.location,
    contact: this.contact,
    deliveryRadius: this.deliveryRadius,
    messages: this.messages
  };
  this.settingsHash = crypto.createHash('md5').update(JSON.stringify(forHash)).digest('hex');
  next();
});

// Static methods
RestaurantSettingsSchema.statics.getCurrentSettings = function () {
  return this.findOne().sort({ version: -1 }).limit(1);
};

RestaurantSettingsSchema.statics.getSettingsByVersion = function (version) {
  return this.findOne({ version: version });
};

// Instance methods
RestaurantSettingsSchema.methods.getStatus = function () {
  if (!this.isOpen) {
    let msg = this.messages.closed;
    // If auto-timing is on, append the opening time
    if (this.timing && this.timing.isAuto && this.timing.openTime) {
      const now = new Date();
      // Get IST time
      const formatter = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: 'numeric', hour12: false });
      const parts = formatter.formatToParts(now);
      const currentHours = parseInt(parts.find(p => p.type === 'hour').value, 10) % 24;
      const currentMinutes = parseInt(parts.find(p => p.type === 'minute').value, 10);
      const currentTime = currentHours * 60 + currentMinutes;

      const [openH, openM] = this.timing.openTime.split(':').map(Number);
      const openTime = openH * 60 + openM;

      let hour = openH;
      const ampm = hour >= 12 ? 'PM' : 'AM';
      hour = hour % 12;
      hour = hour ? hour : 12; 
      const formattedTime = `${hour}:${openM.toString().padStart(2, '0')} ${ampm}`;

      if (currentTime < openTime) {
        msg = `${msg} We will open today at ${formattedTime}.`;
      } else {
        msg = `${msg} We will open tomorrow at ${formattedTime}.`;
      }
    }
    return { available: false, message: msg, type: 'closed' };
  }
  return { available: true, message: 'Restaurant is open and accepting orders', type: 'open' };
};

RestaurantSettingsSchema.methods.getFullAddress = function () {
  const a = this.address;
  return `${a.street}, ${a.city}, ${a.state} ${a.zipCode}, ${a.country}`;
};

export const RestaurantSettings = mongoose.model('RestaurantSettings', RestaurantSettingsSchema);
