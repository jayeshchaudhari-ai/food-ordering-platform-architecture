import { addOrder, deleteOrder, displayOrder, updatestatus, countOrdersByCustomer, getOrdersByRider, assignOrderToRider, notifyRidersForOrder, unassignOrder, updatePaymentStatus } from "../controller/OrderController.js";
import express from "express"
import { adminAuth } from "../middleware/adminAuth.js";
import { customerAuth } from "../middleware/customerAuth.js";
import { riderAuth } from "../controller/RiderController.js";

let OrderRoutes = express.Router()

OrderRoutes.get("/orders", displayOrder)
OrderRoutes.post("/addorder", customerAuth, addOrder)
OrderRoutes.put("/updatestatus/:id", adminAuth, updatestatus)
OrderRoutes.put("/updatepayment/:id", adminAuth, updatePaymentStatus)
OrderRoutes.delete("/deleteorder", adminAuth, deleteOrder)
OrderRoutes.get("/orders/count/:customerId", countOrdersByCustomer)
OrderRoutes.get("/rider/:riderId", riderAuth, getOrdersByRider);
OrderRoutes.post("/assign/:orderId", adminAuth, assignOrderToRider);
OrderRoutes.post("/notify-riders/:orderId", adminAuth, notifyRidersForOrder); // Manually notify riders
OrderRoutes.post("/unassign/:orderId", adminAuth, unassignOrder); // Unassign order and notify riders

export { OrderRoutes }