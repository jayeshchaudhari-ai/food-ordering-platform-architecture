import { addCustomer, deleteCustomerData, dologin, getCustomerData, isBlock, updateProfile, completePasswordRegistration } from "../controller/CustomerController.js";
import express from "express"
import { adminAuth } from "../middleware/adminAuth.js";
import { customerAuth } from "../middleware/customerAuth.js";

let CustomerRoutes = express.Router()

CustomerRoutes.get("/customer", adminAuth, getCustomerData)
CustomerRoutes.post("/addcustomer", addCustomer)
CustomerRoutes.post("/isblock", adminAuth, isBlock)
CustomerRoutes.delete("/deletecustomer", adminAuth, deleteCustomerData)
CustomerRoutes.post("/dologin", dologin)
CustomerRoutes.put("/update-profile/:id", customerAuth, updateProfile)
CustomerRoutes.post("/complete-password-registration", completePasswordRegistration)

export { CustomerRoutes }  