import { addDish, deleteDish, displayAllDish, updatePrice, updateAvailability, updateItemOrder, bulkImportDishes, updateCategoryOrder, updateDish } from "../controller/DishController.js";
import express from "express"
import { uploader } from "../middleware/multerUpload.js";
import { adminAuth } from "../middleware/adminAuth.js";

let DishRoutes = express.Router()

DishRoutes.get("/dishes",displayAllDish)
DishRoutes.post("/adddish", adminAuth, uploader.single('DishImage'), addDish)
DishRoutes.post("/bulkimport", adminAuth, bulkImportDishes)
DishRoutes.put("/updateprice", adminAuth, updatePrice)
DishRoutes.put("/updateavailability", adminAuth, updateAvailability)
DishRoutes.put("/updateitemorder", adminAuth, updateItemOrder)
DishRoutes.put("/updatecategoryorder", adminAuth, updateCategoryOrder)
DishRoutes.put("/updatedish", adminAuth, uploader.single('DishImage'), updateDish)
DishRoutes.delete("/deletedish", adminAuth, deleteDish)

export{DishRoutes}

