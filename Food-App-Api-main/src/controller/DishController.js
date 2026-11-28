import { Dish } from "../models/DishSchema.js"

let addDish = async (req, res) => {
    try {
        let imageUrl = null;
        
        // Handle image upload (Cloudinary or local)
        if (req.file) {
            if (req.file.path && req.file.path.startsWith('http')) {
                // Cloudinary upload
                imageUrl = req.file.path;
            } else {
                // Local file upload (fallback)
                let filePath = req.file.path.replace(/\\/g, "/");
                imageUrl = filePath;
            }
        }
        
        console.log("IMAGE URL", imageUrl);
        
        // Parse variants and addons from request body
        const dishData = { ...req.body, DishImage: imageUrl };
        
        // Handle variants
        if (req.body.variants) {
            try {
                dishData.variants = JSON.parse(req.body.variants);
                dishData.hasVariants = dishData.variants.length > 0;
            } catch (error) {
                console.log("Error parsing variants:", error);
                dishData.variants = [];
                dishData.hasVariants = false;
            }
        }
        
        // Handle addons
        if (req.body.addons) {
            try {
                dishData.addons = JSON.parse(req.body.addons);
                dishData.hasAddons = dishData.addons.length > 0;
            } catch (error) {
                console.log("Error parsing addons:", error);
                dishData.addons = [];
                dishData.hasAddons = false;
            }
        }
        
        let addedDish = await Dish.create(dishData)
        res.status(200).json(addedDish)
    } catch (error) {
        console.log(error)
        res.status(500).json(error)
    }
}

let displayAllDish = async (req, res) => {
    try {
        let displayedDish = await Dish.find().sort({ order: 1, createdAt: 1 })
        res.status(200).json(displayedDish)
    } catch (error) {
        console.log(error)
        res.status(500).json(error)
    }
}

let updatePrice = async (req, res) => {
    try {
        let updatedPrice = await Dish.findByIdAndUpdate(
            {
                _id: req.body.id
            }, {
            DishPrice: req.body.updatePrice
        }, {
            new: true
        }
        )
        res.status(200).json(updatedPrice)
    } catch (error) {
        res.status(500).json(error)
    }
}   

let deleteDish = async (req, res) => {
    try {
        let deletedDish = await Dish.findByIdAndDelete(
            {
                _id: req.body.id
            }
        )
        res.status(200).json(deletedDish)
    } catch (error) {
        res.status(500).json(error)
    }
}

let updateAvailability = async (req, res) => {
    try {
        let updatedDish = await Dish.findByIdAndUpdate(
            {
                _id: req.body.id
            }, {
            available: req.body.available
        }, {
            new: true
        }
        )
        res.status(200).json(updatedDish)
    } catch (error) {
        console.log(error)
        res.status(500).json(error)
    }
}

let updateItemOrder = async (req, res) => {
    try {
        const { draggedId, targetId } = req.body;
        
        // Get all dishes to reorder
        const allDishes = await Dish.find().sort({ order: 1, createdAt: 1 });
        
        // Find indices
        const draggedIndex = allDishes.findIndex(dish => dish._id.toString() === draggedId);
        const targetIndex = allDishes.findIndex(dish => dish._id.toString() === targetId);
        
        if (draggedIndex === -1 || targetIndex === -1) {
            return res.status(400).json({ message: 'Invalid dish IDs' });
        }
        
        // Remove dragged item and insert at target position
        const [draggedDish] = allDishes.splice(draggedIndex, 1);
        allDishes.splice(targetIndex, 0, draggedDish);
        
        // Update order field for all dishes
        const updatePromises = allDishes.map((dish, index) => 
            Dish.findByIdAndUpdate(dish._id, { order: index }, { new: true })
        );
        
        await Promise.all(updatePromises);
        
        res.status(200).json({ message: 'Order updated successfully' });
    } catch (error) {
        console.log(error)
        res.status(500).json(error)
    }
}

let bulkImportDishes = async (req, res) => {
    try {
        const { dishes } = req.body;
        
        if (!Array.isArray(dishes) || dishes.length === 0) {
            return res.status(400).json({ message: 'Invalid dishes data' });
        }

        const results = {
            success: 0,
            failed: 0,
            errors: []
        };

        // Process dishes in batches for better performance
        const batchSize = 10;
        for (let i = 0; i < dishes.length; i += batchSize) {
            const batch = dishes.slice(i, i + batchSize);
            
            const batchPromises = batch.map(async (dishData, batchIndex) => {
                try {
                    const dish = await Dish.create({
                        DishName: dishData.DishName,
                        DishDescription: dishData.DishDescription || "",
                        DishType: dishData.DishType.toLowerCase(),
                        DishCategory: dishData.DishCategory,
                        DishPrice: parseFloat(dishData.DishPrice),
                        available: dishData.available !== undefined ? dishData.available : true,
                        order: i + batchIndex,
                        variants: dishData.variants || [],
                        addons: dishData.addons || [],
                        hasVariants: dishData.variants && dishData.variants.length > 0,
                        hasAddons: dishData.addons && dishData.addons.length > 0
                    });
                    results.success++;
                    return dish;
                } catch (error) {
                    results.failed++;
                    results.errors.push({
                        row: i + batchIndex + 1,
                        dish: dishData.DishName,
                        error: error.message
                    });
                    return null;
                }
            });

            await Promise.all(batchPromises);
        }

        res.status(200).json(results);
    } catch (error) {
        console.log(error);
        res.status(500).json({ message: 'Bulk import failed', error: error.message });
    }
}

let updateCategoryOrder = async (req, res) => {
    try {
        const { categoryOrder } = req.body;
        
        if (!Array.isArray(categoryOrder)) {
            return res.status(400).json({ message: 'Invalid category order' });
        }

        // Get all dishes
        const allDishes = await Dish.find();
        
        // Create a map of category to dishes
        const dishesByCategory = {};
        allDishes.forEach(dish => {
            const category = dish.DishCategory || 'Uncategorized';
            if (!dishesByCategory[category]) {
                dishesByCategory[category] = [];
            }
            dishesByCategory[category].push(dish);
        });

        // Reorder dishes based on new category order
        let newOrder = 0;
        const updatePromises = [];

        // Update dishes in the specified category order
        categoryOrder.forEach(category => {
            if (dishesByCategory[category]) {
                dishesByCategory[category].forEach(dish => {
                    updatePromises.push(
                        Dish.findByIdAndUpdate(dish._id, { order: newOrder++ }, { new: true })
                    );
                });
            }
        });

        // Add uncategorized dishes at the end
        if (dishesByCategory['Uncategorized']) {
            dishesByCategory['Uncategorized'].forEach(dish => {
                updatePromises.push(
                    Dish.findByIdAndUpdate(dish._id, { order: newOrder++ }, { new: true })
                );
            });
        }

        // Add any remaining categories not in the order list
        Object.keys(dishesByCategory).forEach(category => {
            if (!categoryOrder.includes(category) && category !== 'Uncategorized') {
                dishesByCategory[category].forEach(dish => {
                    updatePromises.push(
                        Dish.findByIdAndUpdate(dish._id, { order: newOrder++ }, { new: true })
                    );
                });
            }
        });

        await Promise.all(updatePromises);
        
        res.status(200).json({ 
            message: 'Category order updated successfully',
            categoryOrder: categoryOrder
        });
    } catch (error) {
        console.log(error);
        res.status(500).json({ message: 'Failed to update category order', error: error.message });
    }
}

let updateDish = async (req, res) => {
    try {
        const { id, DishName, DishDescription, DishPrice, DiningPrice, DishCategory, DishType, available, variants, addons } = req.body;
        
        // Prepare update object
        const updateData = {
            DishName,
            DishDescription,
            DishPrice: Number(DishPrice),
            DiningPrice: DiningPrice ? Number(DiningPrice) : undefined,
            DishCategory,
            DishType,
            available: available === 'true' || available === true
        };

        // Handle variants
        if (variants) {
            try {
                updateData.variants = JSON.parse(variants);
                updateData.hasVariants = updateData.variants.length > 0;
            } catch (error) {
                console.log("Error parsing variants:", error);
                updateData.variants = [];
                updateData.hasVariants = false;
            }
        }
        
        // Handle addons
        if (addons) {
            try {
                updateData.addons = JSON.parse(addons);
                updateData.hasAddons = updateData.addons.length > 0;
            } catch (error) {
                console.log("Error parsing addons:", error);
                updateData.addons = [];
                updateData.hasAddons = false;
            }
        }

        // If a new image is uploaded, update the image URL
        if (req.file) {
            if (req.file.path && req.file.path.startsWith('http')) {
                // Cloudinary upload
                updateData.DishImage = req.file.path;
            } else {
                // Local file upload (fallback)
                let filePath = req.file.path.replace(/\\/g, "/");
                updateData.DishImage = filePath;
            }
        }

        // Update the dish
        const updatedDish = await Dish.findByIdAndUpdate(
            { _id: id },
            updateData,
            { new: true, runValidators: true }
        );

        if (!updatedDish) {
            return res.status(404).json({ message: 'Dish not found' });
        }

        res.status(200).json({
            message: 'Dish updated successfully',
            dish: updatedDish
        });
    } catch (error) {
        console.log('Error updating dish:', error);
        res.status(500).json({ 
            message: 'Error updating dish', 
            error: error.message 
        });
    }
}

export { addDish, displayAllDish, updatePrice, deleteDish, updateAvailability, updateItemOrder, bulkImportDishes, updateCategoryOrder, updateDish } 