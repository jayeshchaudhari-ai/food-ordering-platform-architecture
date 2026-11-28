import jwt from 'jsonwebtoken';
import { Customer } from '../models/CustomerSchema.js';

export const customerAuth = async (req, res, next) => {
    try {
        const authHeader = req.header('Authorization');
        
        if (!authHeader) {
            return res.status(401).json({
                success: false,
                message: "Access denied. No token provided."
            });
        }

        const token = authHeader.replace('Bearer ', '');
        
        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Access denied. Token missing."
            });
        }

        // Verify token
        const decoded = jwt.verify(token, process.env.JWT_SECRET || '05748df7b0aff2fcc4b97a25fefc82e3597675a0f0ec1b77b02224621d1ce8743126b6885860557ee5b3358536dcc823f1801a06cae2808258b1dc8083899bbc');
        
        // Check if customer exists and is not blocked
        const customer = await Customer.findById(decoded.customerId).select('-CustomerPassword');
        
        if (!customer) {
            return res.status(401).json({
                success: false,
                message: "Invalid token. Customer not found."
            });
        }

        if (customer.isBlock) {
            return res.status(403).json({
                success: false,
                message: "Access denied. Account is blocked."
            });
        }

        // Add customer info to request
        req.customerId = customer._id;
        req.customer = customer;
        
        next();
    } catch (error) {
        console.error("Customer auth error:", error);
        res.status(401).json({
            success: false,
            message: "Invalid or expired token."
        });
    }
};
