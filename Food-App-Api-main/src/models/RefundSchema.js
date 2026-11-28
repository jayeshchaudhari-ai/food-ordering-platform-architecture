import mongoose from "mongoose";

const RefundSchema = new mongoose.Schema({
  orderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Order",
    required: true
  },
  paymentId: {
    type: String,
    required: true
  },
  razorpayRefundId: {
    type: String,
    required: true
  },
  amount: {
    type: Number,
    required: true
  },
  currency: {
    type: String,
    default: "INR"
  },
  reason: {
    type: String,
    required: true,
    enum: [
      "customer_request",
      "order_cancelled",
      "payment_failure",
      "duplicate_payment",
      "service_not_provided",
      "quality_issue",
      "delivery_issue",
      "other"
    ]
  },
  description: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ["pending", "processed", "failed", "completed"],
    default: "pending"
  },
  refundSpeed: {
    type: String,
    enum: ["normal", "optimum"],
    default: "normal"
  },
  processedAt: Date,
  completedAt: Date,
  notes: {
    type: String
  },
  initiatedBy: {
    type: String,
    enum: ["customer", "admin", "system"],
    required: true
  },
  customerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Customer",
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Update the updatedAt field on save
RefundSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

export const Refund = mongoose.model("Refund", RefundSchema); 