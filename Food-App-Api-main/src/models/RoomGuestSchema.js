import mongoose from "mongoose";

const roomGuestSchema = new mongoose.Schema({
    customerName: {
        type: String,
        required: true,
        trim: true
    },
    mobileNumber: {
        type: String,
        required: true,
        trim: true
    },
    roomNumber: {
        type: String,
        required: true,
        trim: true
    },
    checkInTime: {
        type: Date,
        default: Date.now
    },
    checkOutTime: {
        type: Date,
        default: null
    },
    status: {
        type: String,
        enum: ["active", "checked_out"],
        default: "active"
    }
});

// Optionally, add an index to quickly find active guests by mobile number
roomGuestSchema.index({ mobileNumber: 1, status: 1 });

export const RoomGuest = mongoose.model("RoomGuest", roomGuestSchema);
