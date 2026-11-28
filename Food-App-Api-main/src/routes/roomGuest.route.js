import express from "express";
import {
    checkInGuest,
    checkOutGuest,
    getActiveGuests,
    validateGuest
} from "../controller/roomGuest.controller.js";

const router = express.Router();

// Admin Routes for Reception
router.post("/check-in", checkInGuest);
router.put("/check-out/:id", checkOutGuest);
router.get("/active", getActiveGuests);

// Public route for Customer QR Login
router.post("/validate", validateGuest);

export default router;
