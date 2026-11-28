import express from "express";
import {
  addAddress,
  getCustomerAddresses,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
  getDefaultAddress
} from "../controller/AddressController.js";
import { customerAuth } from "../middleware/customerAuth.js";

const AddressRoutes = express.Router();

// Apply customer authentication to all address routes
AddressRoutes.use(customerAuth);

// Add new address
AddressRoutes.post("/add", addAddress);

// Get all addresses for a customer
AddressRoutes.get("/customer/:customerId", getCustomerAddresses);

// Get default address for a customer
AddressRoutes.get("/default/:customerId", getDefaultAddress);

// Update address
AddressRoutes.put("/update/:addressId", updateAddress);

// Delete address
AddressRoutes.delete("/delete/:addressId", deleteAddress);

// Set default address
AddressRoutes.patch("/set-default/:addressId", setDefaultAddress);

export { AddressRoutes }; 