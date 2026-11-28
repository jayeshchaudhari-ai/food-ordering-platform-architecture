import Promocode from '../models/PromocodeSchema.js';

// Get all promocodes (admin)
export const getAllPromocodes = async (req, res) => {
    try {
        const promocodes = await Promocode.find().sort({ createdAt: -1 });
        res.status(200).json({
            success: true,
            data: promocodes
        });
    } catch (error) {
        console.error('Error fetching promocodes:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch promocodes',
            error: error.message
        });
    }
};

// Get promocode by ID (admin)
export const getPromocodeById = async (req, res) => {
    try {
        const { id } = req.params;
        const promocode = await Promocode.findById(id);
        
        if (!promocode) {
            return res.status(404).json({
                success: false,
                message: 'Promocode not found'
            });
        }
        
        res.status(200).json({
            success: true,
            data: promocode
        });
    } catch (error) {
        console.error('Error fetching promocode:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch promocode',
            error: error.message
        });
    }
};

// Create new promocode (admin)
export const createPromocode = async (req, res) => {
    try {
        const {
            code,
            description,
            discountType,
            discountValue,
            minimumOrderAmount,
            maximumDiscount,
            validFrom,
            validUntil,
            usageLimit,
            isActive
        } = req.body;

        // Check if promocode already exists
        const existingPromocode = await Promocode.findOne({ code: code.toUpperCase() });
        if (existingPromocode) {
            return res.status(400).json({
                success: false,
                message: 'Promocode with this code already exists'
            });
        }

        const promocode = new Promocode({
            code: code.toUpperCase(),
            description,
            discountType,
            discountValue,
            minimumOrderAmount,
            maximumDiscount,
            validFrom,
            validUntil,
            usageLimit,
            isActive: isActive !== undefined ? isActive : true
        });

        const savedPromocode = await promocode.save();
        
        res.status(201).json({
            success: true,
            message: 'Promocode created successfully',
            data: savedPromocode
        });
    } catch (error) {
        console.error('Error creating promocode:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create promocode',
            error: error.message
        });
    }
};

// Update promocode (admin)
export const updatePromocode = async (req, res) => {
    try {
        const { id } = req.params;
        const updateData = req.body;

        // If code is being updated, check for duplicates
        if (updateData.code) {
            const existingPromocode = await Promocode.findOne({ 
                code: updateData.code.toUpperCase(),
                _id: { $ne: id }
            });
            if (existingPromocode) {
                return res.status(400).json({
                    success: false,
                    message: 'Promocode with this code already exists'
                });
            }
            updateData.code = updateData.code.toUpperCase();
        }

        const updatedPromocode = await Promocode.findByIdAndUpdate(
            id,
            updateData,
            { new: true, runValidators: true }
        );

        if (!updatedPromocode) {
            return res.status(404).json({
                success: false,
                message: 'Promocode not found'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Promocode updated successfully',
            data: updatedPromocode
        });
    } catch (error) {
        console.error('Error updating promocode:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update promocode',
            error: error.message
        });
    }
};

// Delete promocode (admin)
export const deletePromocode = async (req, res) => {
    try {
        const { id } = req.params;
        const deletedPromocode = await Promocode.findByIdAndDelete(id);

        if (!deletedPromocode) {
            return res.status(404).json({
                success: false,
                message: 'Promocode not found'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Promocode deleted successfully'
        });
    } catch (error) {
        console.error('Error deleting promocode:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete promocode',
            error: error.message
        });
    }
};

// Validate coupon (public)
export const validateCoupon = async (req, res) => {
    try {
        const { code, orderAmount } = req.body;

        if (!code || !orderAmount) {
            return res.status(400).json({
                success: false,
                message: 'Code and order amount are required'
            });
        }

        const promocode = await Promocode.findOne({ 
            code: code.toUpperCase(),
            isActive: true
        });

        if (!promocode) {
            return res.status(404).json({
                success: false,
                message: 'Invalid promocode'
            });
        }

        // Check if promocode is expired
        const now = new Date();
        if (promocode.validUntil && now > new Date(promocode.validUntil)) {
            return res.status(400).json({
                success: false,
                message: 'Promocode has expired'
            });
        }

        // Check if promocode is not yet valid
        if (promocode.validFrom && now < new Date(promocode.validFrom)) {
            return res.status(400).json({
                success: false,
                message: 'Promocode is not yet valid'
            });
        }

        // Check minimum order amount
        if (promocode.minimumOrderAmount && orderAmount < promocode.minimumOrderAmount) {
            return res.status(400).json({
                success: false,
                message: `Minimum order amount of ₹${promocode.minimumOrderAmount} required`
            });
        }

        // Check usage limit
        if (promocode.usageLimit && promocode.usedCount >= promocode.usageLimit) {
            return res.status(400).json({
                success: false,
                message: 'Promocode usage limit reached'
            });
        }

        // Calculate discount
        let discountAmount = 0;
        if (promocode.discountType === 'percentage') {
            discountAmount = (orderAmount * promocode.discountValue) / 100;
            if (promocode.maximumDiscount) {
                discountAmount = Math.min(discountAmount, promocode.maximumDiscount);
            }
        } else {
            discountAmount = promocode.discountValue;
        }

        res.status(200).json({
            success: true,
            message: 'Promocode is valid',
            data: {
                promocode: {
                    id: promocode._id,
                    code: promocode.code,
                    description: promocode.description,
                    discountType: promocode.discountType,
                    discountValue: promocode.discountValue,
                    maximumDiscount: promocode.maximumDiscount
                },
                discountAmount,
                finalAmount: orderAmount - discountAmount
            }
        });
    } catch (error) {
        console.error('Error validating promocode:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to validate promocode',
            error: error.message
        });
    }
};

// Apply coupon (public)
export const applyCoupon = async (req, res) => {
    try {
        const { code, orderAmount } = req.body;

        if (!code || !orderAmount) {
            return res.status(400).json({
                success: false,
                message: 'Code and order amount are required'
            });
        }

        const promocode = await Promocode.findOne({ 
            code: code.toUpperCase(),
            isActive: true
        });

        if (!promocode) {
            return res.status(404).json({
                success: false,
                message: 'Invalid promocode'
            });
        }

        // Check if promocode is expired
        const now = new Date();
        if (promocode.validUntil && now > new Date(promocode.validUntil)) {
            return res.status(400).json({
                success: false,
                message: 'Promocode has expired'
            });
        }

        // Check if promocode is not yet valid
        if (promocode.validFrom && now < new Date(promocode.validFrom)) {
            return res.status(400).json({
                success: false,
                message: 'Promocode is not yet valid'
            });
        }

        // Check minimum order amount
        if (promocode.minimumOrderAmount && orderAmount < promocode.minimumOrderAmount) {
            return res.status(400).json({
                success: false,
                message: `Minimum order amount of ₹${promocode.minimumOrderAmount} required`
            });
        }

        // Check usage limit
        if (promocode.usageLimit && promocode.usedCount >= promocode.usageLimit) {
            return res.status(400).json({
                success: false,
                message: 'Promocode usage limit reached'
            });
        }

        // Calculate discount
        let discountAmount = 0;
        if (promocode.discountType === 'percentage') {
            discountAmount = (orderAmount * promocode.discountValue) / 100;
            if (promocode.maximumDiscount) {
                discountAmount = Math.min(discountAmount, promocode.maximumDiscount);
            }
        } else {
            discountAmount = promocode.discountValue;
        }

        // Increment usage count
        await Promocode.findByIdAndUpdate(promocode._id, {
            $inc: { usedCount: 1 }
        });

        res.status(200).json({
            success: true,
            message: 'Promocode applied successfully',
            data: {
                promocode: {
                    id: promocode._id,
                    code: promocode.code,
                    description: promocode.description,
                    discountType: promocode.discountType,
                    discountValue: promocode.discountValue,
                    maximumDiscount: promocode.maximumDiscount
                },
                discountAmount,
                finalAmount: orderAmount - discountAmount
            }
        });
    } catch (error) {
        console.error('Error applying promocode:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to apply promocode',
            error: error.message
        });
    }
};

// Get promocode statistics (admin)
export const getPromocodeStats = async (req, res) => {
    try {
        const totalPromocodes = await Promocode.countDocuments();
        const activePromocodes = await Promocode.countDocuments({ isActive: true });
        const expiredPromocodes = await Promocode.countDocuments({
            validUntil: { $lt: new Date() }
        });

        const mostUsedPromocodes = await Promocode.find()
            .sort({ usedCount: -1 })
            .limit(5)
            .select('code description usedCount');

        res.status(200).json({
            success: true,
            data: {
                totalPromocodes,
                activePromocodes,
                expiredPromocodes,
                mostUsedPromocodes
            }
        });
    } catch (error) {
        console.error('Error fetching promocode stats:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch promocode statistics',
            error: error.message
        });
    }
};

// Get public promocodes (for customers)
export const getPublicPromocodes = async (req, res) => {
    try {
        const now = new Date();
        const promocodes = await Promocode.find({
            isActive: true,
            validFrom: { $lte: now },
            validUntil: { $gte: now }
        }).sort({ createdAt: -1 });

        // Transform the data to match frontend expectations
        const publicPromocodes = promocodes.map(promo => ({
            _id: promo._id,
            promoCode: promo.code,
            description: promo.description,
            discountType: promo.discountType === 'percentage' ? 'percentage' : 'flat',
            discountValue: promo.discountValue,
            minOrder: promo.minimumOrderAmount,
            maxDiscount: promo.maximumDiscount,
            startDate: promo.validFrom,
            endDate: promo.validUntil,
            isPublic: true,
            isActive: promo.isActive,
            usageLimit: promo.usageLimit,
            usedCount: promo.usedCount
        }));

        res.status(200).json({
            success: true,
            data: publicPromocodes
        });
    } catch (error) {
        console.error('Error fetching public promocodes:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch promocodes',
            error: error.message
        });
    }
}; 