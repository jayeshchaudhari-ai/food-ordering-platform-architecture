import { RoomGuest } from "../models/RoomGuestSchema.js";

// Check-in a new guest
export const checkInGuest = async (req, res) => {
    try {
        const { customerName, mobileNumber, roomNumber } = req.body;

        if (!customerName || !mobileNumber || !roomNumber) {
            return res.status(400).json({ success: false, message: "All fields are required" });
        }

        // Check if there's already an active guest in that room
        const existingRoomGuest = await RoomGuest.findOne({ roomNumber, status: "active" });
        if (existingRoomGuest) {
            return res.status(400).json({ success: false, message: `Room ${roomNumber} is already occupied by ${existingRoomGuest.customerName}` });
        }

        // Check if the mobile number is already checked in somewhere else
        const existingMobileGuest = await RoomGuest.findOne({ mobileNumber, status: "active" });
        if (existingMobileGuest) {
            return res.status(400).json({ success: false, message: `Mobile number ${mobileNumber} is already checked into room ${existingMobileGuest.roomNumber}` });
        }

        const newGuest = new RoomGuest({
            customerName,
            mobileNumber,
            roomNumber,
            status: "active"
        });

        await newGuest.save();

        res.status(201).json({
            success: true,
            message: "Guest checked in successfully",
            guest: newGuest
        });
    } catch (error) {
        console.error("Check-in Error:", error);
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};

// Check-out a guest
export const checkOutGuest = async (req, res) => {
    try {
        const { id } = req.params;

        const guest = await RoomGuest.findById(id);
        if (!guest) {
            return res.status(404).json({ success: false, message: "Guest session not found" });
        }

        if (guest.status === "checked_out") {
            return res.status(400).json({ success: false, message: "Guest is already checked out" });
        }

        guest.status = "checked_out";
        guest.checkOutTime = new Date();
        await guest.save();

        res.status(200).json({
            success: true,
            message: "Guest checked out successfully",
            guest
        });
    } catch (error) {
        console.error("Check-out Error:", error);
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};

// Get all active guests (for Admin Panel)
export const getActiveGuests = async (req, res) => {
    try {
        const guests = await RoomGuest.find({ status: "active" }).sort({ checkInTime: -1 });
        
        res.status(200).json({
            success: true,
            guests
        });
    } catch (error) {
        console.error("Get Active Guests Error:", error);
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};

// Validate mobile number for customer QR login
export const validateGuest = async (req, res) => {
    try {
        const { mobileNumber } = req.body;

        if (!mobileNumber) {
            return res.status(400).json({ success: false, message: "Mobile number is required" });
        }

        const guest = await RoomGuest.findOne({ mobileNumber, status: "active" });

        if (!guest) {
            return res.status(404).json({ success: false, message: "No active check-in found for this mobile number." });
        }

        res.status(200).json({
            success: true,
            message: "Validation successful",
            guest: {
                id: guest._id,
                customerName: guest.customerName,
                roomNumber: guest.roomNumber,
                mobileNumber: guest.mobileNumber
            }
        });
    } catch (error) {
        console.error("Validate Guest Error:", error);
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};
