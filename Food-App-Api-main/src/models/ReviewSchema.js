import mongoose from "mongoose";

let ReviewSchema = mongoose.Schema(
    {
        Rating: {
            type: Number, 
            required: [true, "Rating is required"],
            min: [1, "Rating must be at least 1"],
            max: [5, "Rating cannot exceed 5"]
        },
        Comment: {
            type: String,
            required: [true, "Comment is required"],
            trim: true,
            maxlength: [500, "Comment cannot exceed 500 characters"]
        },
        Images: [{type: String}], // Array of image URLs
        ReviewDate: {
            type: Date, 
            default: new Date()
        },
        CustomerId: {
            type: mongoose.Types.ObjectId, 
            ref: 'Customer',
            required: [true, "Customer ID is required"]
        },
        OrderId: {
            type: mongoose.Types.ObjectId, 
            ref: 'Order',
            required: [true, "Order ID is required"],
            unique: true // Prevent duplicate reviews for same order
        }
    },
    {
        timestamps: true // Adds createdAt and updatedAt fields
    }
)

// Create index for better query performance
ReviewSchema.index({ CustomerId: 1, ReviewDate: -1 });
ReviewSchema.index({ OrderId: 1 }, { unique: true });

export const Review = mongoose.model('Review', ReviewSchema);