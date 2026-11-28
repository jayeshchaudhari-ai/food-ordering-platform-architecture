import mongoose from 'mongoose';

const chargesSchema = new mongoose.Schema({
  packaging: {
    enabled: {
      type: Boolean,
      default: true
    },
    type: {
      type: String,
      enum: ['fixed', 'percentage', 'per_item'],
      default: 'fixed'
    },
    value: {
      type: Number,
      default: 0,
      min: 0
    },
    description: {
      type: String,
      default: 'Packaging charges for food items'
    }
  },
  delivery: {
    enabled: {
      type: Boolean,
      default: true
    },
    baseKm: {
      type: Number,
      default: 5,
      min: 0
    },
    baseCharge: {
      type: Number,
      default: 0,
      min: 0
    },
    perKmCharge: {
      type: Number,
      default: 0,
      min: 0
    },
    freeDelivery: {
      enabled: {
        type: Boolean,
        default: false
      },
      minimumOrder: {
        type: Number,
        default: 0,
        min: 0
      }
    },
    description: {
      type: String,
      default: 'Delivery charges based on distance'
    }
  },
  gst: {
    enabled: {
      type: Boolean,
      default: true
    },
    percentage: {
      type: Number,
      default: 5,
      min: 0,
      max: 100
    },
    description: {
      type: String,
      default: 'Goods and Services Tax'
    }
  }
}, {
  timestamps: true
});

// Create a single document for charges configuration
chargesSchema.statics.getCharges = async function() {
  let charges = await this.findOne();
  if (!charges) {
    // Create default charges if none exist
    charges = await this.create({});
  }
  return charges;
};

chargesSchema.statics.updateCharges = async function(chargesData) {
  let charges = await this.findOne();
  if (!charges) {
    charges = new this(chargesData);
  } else {
    Object.assign(charges, chargesData);
  }
  return await charges.save();
};

export default mongoose.model('Charges', chargesSchema); 