import express from "express";
import {
  getAllRestaurants,
  getRestaurantById,
  addRestaurant,
  updateRestaurant,
  deleteRestaurant,
  getRestaurantsNearby
} from "../controller/RestaurantController.js";
import { adminAuth } from "../middleware/adminAuth.js";

const RestaurantRoutes = express.Router();

// Get all restaurants
RestaurantRoutes.get("/all", getAllRestaurants);

// Get restaurants nearby
RestaurantRoutes.get("/nearby", getRestaurantsNearby);

// Get restaurant by ID
RestaurantRoutes.get("/:restaurantId", getRestaurantById);

// Add new restaurant
RestaurantRoutes.post("/add", adminAuth, addRestaurant);

// Update restaurant
RestaurantRoutes.put("/update/:restaurantId", adminAuth, updateRestaurant);

// Delete restaurant
RestaurantRoutes.delete("/delete/:restaurantId", adminAuth, deleteRestaurant);

export { RestaurantRoutes }; 