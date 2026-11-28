import mongoose from "mongoose";

const orderSchema = new mongoose.Schema({
    customerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Customer",
        required: false
    },
    guestName: {
        type: String,
        default: null
    },
    orderItems: [
        {
            dishId: {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Dish",
                required: true
            },
            quantity: {
                type: Number,
                required: true,
                min: 1
            },
            price: {
                type: Number,
                required: true
            },
            selectedVariant: {
                type: Object,
                default: null
            },
            selectedVariants: {
                type: [Object],
                default: []
            },
            selectedAddons: {
                type: [Object],
                default: []
            }
        }
    ],
    totalAmount: {
        type: Number,
        required: true
    },
    orderType: {
        type: String,
        enum: ["delivery", "takeaway", "room"],
        default: "delivery"
    },
    roomNumber: {
        type: String,
        default: null
    },
    guestMobile: {
        type: String,
        default: null
    },
    OrderStatus: {
        type: String,
        enum: ["placed", "preparing", "ready", "dispatch", "delivered", "cancelled"],
        default: "placed"
    },
    OrderDate: {
        type: Date,
        default: Date.now
    },
    deliveryAddress: {
        street: String,
        city: String,
        state: String,
        zipCode: String,
        fullAddress: String,
        coordinates: {
            lat: Number,
            lng: Number
        }
    },
    assignedRider: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Rider",
        default: null
    },
    statusTimestamps: {
        placed: Date,
        preparing: Date,
        ready: Date,
        dispatch: Date,
        delivered: Date,
        cancelled: Date
    },
    acceptedAt: {
        type: Date
    },
    readyAt: {
        type: Date
    },
    pickedUpAt: {
        type: Date
    },
    deliveredAt: {
        type: Date
    },
    cancelledAt: {
        type: Date
    },
    // Delivery time estimation fields
    estimatedDeliveryTime: {
        type: Date
    },
    estimatedPreparationTime: {
        type: Number, // in minutes
        default: 20
    },
    estimatedDeliveryDuration: {
        type: Number, // in minutes
        default: 25
    },
    actualDeliveryTime: {
        type: Date
    },
    paymentMethod: {
        type: String,
        enum: ["Cash", "Card", "UPI", "Razorpay", "Online Payment", "Cash on Delivery"],
        required: true
    },
    paymentStatus: {
        type: String,
        enum: ["pending", "completed", "failed", "refunded"],
        default: "pending"
    },
    paymentDetails: {
        paymentId: String,
        orderId: String,
        method: String,
        timestamp: Date,
        refundId: String,
        refundedAt: Date
    },
    charges: {
        subtotal: Number,
        packagingCharge: Number,
        deliveryCharge: Number,
        gst: Number,
        gstAmount: Number,
        totalCharges: Number,
        discount: Number,
        grandTotal: Number
    },
    appliedCoupon: {
        code: String,
        discount: Number
    },
    specialInstructions: String,
    cancellationReason: {
        type: String,
        default: null
    }
});

// Pre-save middleware to update status timestamps and calculate delivery time
orderSchema.pre('save', function(next) {
    if (this.isModified('OrderStatus')) {
        this.statusTimestamps[this.OrderStatus] = new Date();
        
        // Calculate estimated delivery time when order is placed
        if (this.OrderStatus === 'placed' && !this.estimatedDeliveryTime) {
            const now = new Date();
            const totalEstimatedMinutes = this.estimatedPreparationTime + this.estimatedDeliveryDuration;
            this.estimatedDeliveryTime = new Date(now.getTime() + totalEstimatedMinutes * 60000);
        }
        
        // Update estimated delivery time when status changes
        if (this.OrderStatus === 'preparing' && this.acceptedAt) {
            const acceptedTime = new Date(this.acceptedAt);
            const remainingMinutes = this.estimatedDeliveryDuration;
            this.estimatedDeliveryTime = new Date(acceptedTime.getTime() + remainingMinutes * 60000);
        }
        
        // Set actual delivery time when delivered
        if (this.OrderStatus === 'delivered') {
            this.actualDeliveryTime = new Date();
        }
    }
    next();
});

// Pre-update middleware to update status timestamps
orderSchema.pre('findOneAndUpdate', function(next) {
    if (this._update.OrderStatus) {
        this._update[`statusTimestamps.${this._update.OrderStatus}`] = new Date();
    }
    next();
});

export const Order = mongoose.model('Order', orderSchema);