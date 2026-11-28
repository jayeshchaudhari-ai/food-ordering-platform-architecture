import mongoose from 'mongoose';

const promocodeSchema = new mongoose.Schema({
    code: {
        type: String,
        required: true,
        unique: true,
        uppercase: true,
        trim: true
    },
    description: {
        type: String,
        required: true,
        trim: true
    },
    discountType: {
        type: String,
        required: true,
        enum: ['percentage', 'fixed'],
        default: 'percentage'
    },
    discountValue: {
        type: Number,
        required: true,
        min: 0
    },
    minimumOrderAmount: {
        type: Number,
        default: 0,
        min: 0
    },
    maximumDiscount: {
        type: Number,
        default: null,
        min: 0
    },
    validFrom: {
        type: Date,
        default: Date.now
    },
    validUntil: {
        type: Date,
        required: true
    },
    usageLimit: {
        type: Number,
        default: null,
        min: 1
    },
    usedCount: {
        type: Number,
        default: 0,
        min: 0
    },
    isActive: {
        type: Boolean,
        default: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

// Index for better query performance
promocodeSchema.index({ code: 1 });
promocodeSchema.index({ isActive: 1 });
promocodeSchema.index({ validUntil: 1 });

// Virtual for checking if promocode is expired
promocodeSchema.virtual('isExpired').get(function() {
    return this.validUntil && new Date() > this.validUntil;
});

// Virtual for checking if promocode is valid
promocodeSchema.virtual('isValid').get(function() {
    const now = new Date();
    return this.isActive && 
           (!this.validFrom || now >= this.validFrom) &&
           (!this.validUntil || now <= this.validUntil) &&
           (!this.usageLimit || this.usedCount < this.usageLimit);
});

// Method to calculate discount amount
promocodeSchema.methods.calculateDiscount = function(orderAmount) {
    if (!this.isValid || orderAmount < this.minimumOrderAmount) {
        return 0;
    }

    let discountAmount = 0;
    if (this.discountType === 'percentage') {
        discountAmount = (orderAmount * this.discountValue) / 100;
        if (this.maximumDiscount) {
            discountAmount = Math.min(discountAmount, this.maximumDiscount);
        }
    } else {
        discountAmount = this.discountValue;
    }

    return Math.min(discountAmount, orderAmount); // Can't discount more than order amount
};

// Pre-save middleware to update timestamps
promocodeSchema.pre('save', function(next) {
    this.updatedAt = new Date();
    next();
});

const Promocode = mongoose.model('Promocode', promocodeSchema);

export default Promocode; 