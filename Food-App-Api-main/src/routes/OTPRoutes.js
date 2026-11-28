import express from "express";
import { 
  sendOTPController, 
  verifyOTPController, 
  completeRegistrationController,
  googleLoginController,
  checkUserController
} from "../controller/OTPController.js";

const router = express.Router();

// Send OTP
router.post("/send-otp", sendOTPController);

// Verify OTP
router.post("/verify-otp", verifyOTPController);

// Complete registration for new users
router.post("/complete-registration", completeRegistrationController);

// Google login
router.post("/google-login", googleLoginController);

// Check if user exists by phone number
router.post("/check-user", checkUserController);

export default router; 