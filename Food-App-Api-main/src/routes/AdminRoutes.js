import express from "express";
import {
  adminLogin,
  registerAdmin,
  updateAdmin,
  toggleAdminStatus,
  deleteAdmin,
  getAdminProfile,
  updateAdminProfile,
  getAllAdmins,
  createSuperAdmin
} from "../controller/AdminController.js";
import { adminAuth, requireRole, requirePermission } from "../middleware/adminAuth.js";

import {
  getAllRiders,
  updateRiderAdminStatus
} from "../controller/RiderController.js";

const router = express.Router();

// Public routes (no authentication required)
router.post("/login", adminLogin);
router.post("/setup", createSuperAdmin); // For first time setup

// Protected routes (authentication required)
router.get("/profile", adminAuth, getAdminProfile);
router.put("/profile", adminAuth, updateAdminProfile);

// Rider Management Routes
router.get("/riders", adminAuth, getAllRiders);
router.put("/riders/:riderId/status", adminAuth, updateRiderAdminStatus);

// Admin management routes (super admin only)
router.get("/all", adminAuth, requireRole(['super_admin']), getAllAdmins);
router.post("/register", adminAuth, requireRole(['super_admin']), registerAdmin);
router.put("/update/:adminId", adminAuth, requireRole(['super_admin']), updateAdmin);
router.put("/toggle-status/:adminId", adminAuth, requireRole(['super_admin']), toggleAdminStatus);
router.delete("/delete/:adminId", adminAuth, requireRole(['super_admin']), deleteAdmin);

export default router; 