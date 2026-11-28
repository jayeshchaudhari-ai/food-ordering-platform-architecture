import mongoose from "mongoose";

const RestaurantSchema = new mongoose.Schema({
  restaurantName: {
    type: String,
    required: [true, 'Restaurant name is required'],
    trim: true
  },
  address: {
    type: String,
    required: [true, 'Restaurant address is required'],
    trim: true
  },
  coordinates: {
    lat: {
      type: Number,
      required: [true, 'Latitude is required']
    },
    lng: {
      type: Number,
      required: [true, 'Longitude is required']
    }
  },
  phone: {
    type: String,
    trim: true
  },
  email: {
    type: String,
    trim: true
  },
  isActive: {
    type: Boolean,
    default: true
  },
  deliveryRadius: {
    type: Number,
    default: 10 // in kilometers
  },
  openingHours: {
    open: String,
    close: String
  }
}, {
  timestamps: true
});

// Index for location-based queries
RestaurantSchema.index({ coordinates: "2dsphere" });

export const Restaurant = mongoose.model('Restaurant', RestaurantSchema); 