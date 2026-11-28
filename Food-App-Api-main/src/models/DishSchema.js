import mongoose from "mongoose";

let DishSchema = mongoose.Schema(
    {
        DishName :{type:String, required:[true,"Enter Dish Name"]},
        DishDescription :{type:String, default: ""},
        DishType :{type:String,enum:["veg","nonveg","egg"], required:[true,"Enter Dish Type"]},
        DishCategory :{type:String, required:[true,"Enter Dish category"]},
        DishPrice :{type:Number, min:[0,"Greater Than 0"]},
        DiningPrice :{type:Number, min:[0,"Greater Than 0"]},
        DishImage :{type:String},
        available: {type: Boolean, default: true},
        order: {type: Number, default: 0},
        // Variants for different sizes/portions
        variants: [{
            name: {type: String, required: true}, // e.g., "Small", "Medium", "Large"
            price: {type: Number, required: true, min: 0},
            diningPrice: {type: Number, min: 0},
            available: {type: Boolean, default: true}
        }],
        // Addons for extra toppings/ingredients
        addons: [{
            name: {type: String, required: true}, // e.g., "Extra Cheese", "Extra Spice"
            price: {type: Number, required: true, min: 0},
            available: {type: Boolean, default: true}
        }],
        // Whether the dish has variants/addons enabled
        hasVariants: {type: Boolean, default: false},
        hasAddons: {type: Boolean, default: false}
    },
    {timestamps:true}
)

export const Dish = mongoose.model("Dish", DishSchema);
