import dotenv from 'dotenv';
dotenv.config();
import { Customer } from "../models/CustomerSchema.js";
import jwt from "jsonwebtoken";
import axios from "axios";
import bcrypt from "bcryptjs";

const TWOFACTOR_API_KEY = process.env.TWOFACTOR_API_KEY;
console.log('OTPController 2FACTOR KEY:', process.env.TWOFACTOR_API_KEY);

const generateToken = (customerId) => {
  return jwt.sign(
    { customerId },
    process.env.JWT_SECRET || '05748df7b0aff2fcc4b97a25fefc82e3597675a0f0ec1b77b02224621d1ce8743126b6885860557ee5b3358536dcc823f1801a06cae2808258b1dc8083899bbc',
    { expiresIn: '30d' }
  );
};

// Store OTP session IDs temporarily (in production, use Redis or database)
const otpStore = new Map();

// Send OTP via 2Factor
const sendOTP = async (phoneNumber) => {
  try {
    // 2Factor expects phone number without +91, so ensure it's correct
    const formattedPhone = phoneNumber.startsWith('+91') ? phoneNumber.slice(3) : phoneNumber;
    const url = `https://2factor.in/API/V1/${TWOFACTOR_API_KEY}/SMS/${formattedPhone}/AUTOGEN`;
    const response = await axios.get(url);

    if (response.data.Status === "Success") {
      // Save session ID for verification
      otpStore.set(phoneNumber, {
        sessionId: response.data.Details,
        expiresAt: Date.now() + 5 * 60 * 1000 // 5 minutes
      });
      return { success: true, method: '2factor' };
    } else {
      return { success: false, error: response.data.Details };
    }
  } catch (error) {
    console.error("2Factor sendOTP error:", error);
    return { success: false, error: error.message };
  }
};

// Send OTP endpoint
const sendOTPController = async (req, res) => {
  try {
    const { phoneNumber } = req.body;
    if (!phoneNumber) {
      return res.status(400).json({ success: false, message: "Phone number is required" });
    }
    const result = await sendOTP(phoneNumber);
    if (result.success) {
      res.status(200).json({ success: true, message: "OTP sent successfully", method: result.method });
    } else {
      res.status(500).json({ success: false, message: result.error || "Failed to send OTP" });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// Verify OTP endpoint
const verifyOTPController = async (req, res) => {
  try {
    const { phoneNumber, otp } = req.body;
    if (!phoneNumber || !otp) {
      return res.status(400).json({ success: false, message: "Phone number and OTP are required" });
    }

    const storedData = otpStore.get(phoneNumber);
    if (!storedData) {
      return res.status(400).json({ success: false, message: "OTP expired or not found" });
    }

    // Verify OTP with 2Factor
    const url = `https://2factor.in/API/V1/${TWOFACTOR_API_KEY}/SMS/VERIFY/${storedData.sessionId}/${otp}`;
    const response = await axios.get(url);

    if (response.data.Status === "Success" && response.data.Details === "OTP Matched") {
      otpStore.delete(phoneNumber); // Clean up
      // Existing user check and registration logic (keep as is)
      const existingUser = await Customer.findOne({ CustomerMob: phoneNumber });
      if (existingUser) {
        if (existingUser.isBlock) {
          return res.status(403).json({
            success: false,
            message: "Access denied. Your account is blocked."
          });
        }
        const token = generateToken(existingUser._id);
        res.status(200).json({
          success: true,
          isNewUser: false,
          userData: existingUser,
          token,
          message: "Login successful"
        });
      } else {
        const tempUserData = { CustomerMob: phoneNumber, isProfileComplete: false };
        res.status(200).json({
          success: true,
          isNewUser: true,
          userData: tempUserData,
          message: "OTP verified. Please complete registration."
        });
      }
    } else {
      res.status(400).json({ success: false, message: response.data.Details || "Invalid OTP" });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// Complete registration endpoint (unchanged)
const completeRegistrationController = async (req, res) => {
  try {
    console.log("Complete registration request body:", req.body);
    console.log("Database connection status:", Customer.db.readyState);

    const { CustomerName, CustomerMob, CustomerPassword } = req.body;

    if (!CustomerName || !CustomerMob || !CustomerPassword) {
      console.log("Missing required fields:", { CustomerName, CustomerMob });
      return res.status(400).json({
        success: false,
        message: "Name, phone number, and password are required"
      });
    }

    // Check if user already exists
    const existingUser = await Customer.findOne({ CustomerMob: CustomerMob });

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: "User already exists with this phone number"
      });
    }

    // Create new user
    const salt = bcrypt.genSaltSync(10);
    const hashedPassword = bcrypt.hashSync(CustomerPassword, salt);

    const userData = {
      CustomerName,
      CustomerMob,
      CustomerPassword: hashedPassword,
      isProfileComplete: false,
      authMethod: 'password', // They have a password now, so authMethod is password (or they can use both)
      isBlock: false
    };

    const newUser = await Customer.create(userData);
    const token = generateToken(newUser._id);

    res.status(200).json({
      success: true,
      userData: newUser,
      token,
      message: "Registration completed successfully"
    });
  } catch (error) {
    console.error("Error in completeRegistration:", error);
    console.error("Error details:", {
      message: error.message,
      stack: error.stack,
      name: error.name
    });
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message
    });
  }
};

// Check if user exists by phone number (unchanged)
const checkUserController = async (req, res) => {
  try {
    const { phoneNumber } = req.body;

    if (!phoneNumber) {
      return res.status(400).json({
        success: false,
        message: "Phone number is required"
      });
    }

    // Check if user exists
    const existingUser = await Customer.findOne({ CustomerMob: phoneNumber });

    if (existingUser) {
      res.status(200).json({
        success: true,
        exists: true,
        userData: existingUser,
        message: "User found"
      });
    } else {
      res.status(200).json({
        success: true,
        exists: false,
        message: "User not found"
      });
    }
  } catch (error) {
    console.error("Error in checkUser:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
};

// Google login endpoint (unchanged)
const googleLoginController = async (req, res) => {
  try {
    const { email, name, picture, googleId } = req.body;

    if (!email || !name || !googleId) {
      return res.status(400).json({
        success: false,
        message: "Email, name, and Google ID are required"
      });
    }

    // Check if user exists
    let user = await Customer.findOne({ CustomerEmail: email });

    if (!user) {
      // Create new user
      user = await Customer.create({
        CustomerName: name,
        CustomerEmail: email,
        CustomerMob: "", // Can be filled later
        CustomerGender: "",
        CustomerPassword: "", // No password for Google auth
        googleId: googleId,
        profilePicture: picture,
        isProfileComplete: false,
        isBlock: false
      });
    } else {
      // Update existing user with Google info if needed
      if (user.isBlock) {
        return res.status(403).json({
          success: false,
          message: "Access denied. Your account is blocked."
        });
      }
      if (!user.googleId) {
        user.googleId = googleId;
        user.profilePicture = picture;
        await user.save();
      }
    }
    const token = generateToken(user._id);

    res.status(200).json({
      success: true,
      userData: user,
      token,
      message: "Google login successful"
    });
  } catch (error) {
    console.error("Error in googleLogin:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
};

export {
  sendOTPController,
  verifyOTPController,
  completeRegistrationController,
  googleLoginController,
  checkUserController
}; 