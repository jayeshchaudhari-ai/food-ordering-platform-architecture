import {addReview, displayReviews, deleteReview, getReviewStats} from "../controller/ReviewController.js";
import express from "express"
import { uploader } from "../middleware/multerUpload.js";
import { adminAuth } from "../middleware/adminAuth.js";
import { customerAuth } from "../middleware/customerAuth.js";

console.log('🔍 ReviewRoutes file loaded');

let ReviewRoutes = express.Router()

console.log('🔍 ReviewRoutes router created');

ReviewRoutes.get("/test", (req, res) => {
    console.log('🔍 Test endpoint hit');
    res.json({ message: "Review routes are working", timestamp: new Date().toISOString() });
});

ReviewRoutes.get("/displayreviews",displayReviews)
ReviewRoutes.get("/stats", getReviewStats)
ReviewRoutes.post("/addReview", customerAuth, uploader.array('images', 3), addReview)
ReviewRoutes.delete("/deletereview/:id", adminAuth, deleteReview)
// ReviewRoutes.put("/updateprice",updatePrice)
// ReviewRoutes.delete("/deletedish",deleteDish)

console.log('🔍 ReviewRoutes configured, exporting...');

export{ReviewRoutes}

