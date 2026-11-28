import {Review} from "../models/ReviewSchema.js";
import {Customer} from "../models/CustomerSchema.js";
import {Order} from "../models/OrderSchema.js";

console.log('🔍 ReviewController loaded');

let addReview = async (req,res) => {
    try{
        console.log('📝 Adding review with data:', req.body);
        console.log('📝 Files:', req.files);
        
        // Extract data from form
        const { Rating, Comment, CustomerId, OrderId } = req.body;
        
        // Validate required fields
        if (!Rating || !Comment || !CustomerId || !OrderId) {
            return res.status(400).json({ 
                message: "Missing required fields: Rating, Comment, CustomerId, OrderId" 
            });
        }
        
        // Check if review already exists for this order
        const existingReview = await Review.findOne({ OrderId });
        if (existingReview) {
            return res.status(409).json({ 
                message: "Review already exists for this order" 
            });
        }
        
        // Process images if any
        let imageUrls = [];
        if (req.files && req.files.length > 0) {
            // For now, we'll store the file names
            // In production, you'd upload to Cloudinary or similar
            imageUrls = req.files.map(file => file.filename);
        }
        
        // Create review object
        const reviewData = {
            Rating: parseInt(Rating),
            Comment: Comment.trim(),
            CustomerId: CustomerId,
            OrderId: OrderId,
            Images: imageUrls,
            ReviewDate: new Date()
        };
        
        console.log('📝 Creating review with data:', reviewData);
        
        let addedReview = await Review.create(reviewData);
        
        // Populate the review with customer and order details
        const populatedReview = await Review.findById(addedReview._id)
            .populate('CustomerId', 'CustomerName CustomerEmail CustomerMob profilePicture')
            .populate('OrderId', 'OrderDate totalAmount');
        
        console.log('✅ Review created successfully:', populatedReview);
        
        res.status(200).json({
            message: "Review submitted successfully!",
            review: populatedReview
        });
        
    } catch(error){
        console.error('❌ Error adding review:', error);
        res.status(500).json({
            message: "Error submitting review",
            error: error.message
        });
    }
}

let displayReviews = async (req,res)=> {
    try{
        const { customerId } = req.query;
        
        // Build query object
        let query = {};
        
        // If customerId is provided, filter by it
        if (customerId) {
            query.CustomerId = customerId;
            console.log(`🔍 Fetching reviews for customer: ${customerId}`);
        } else {
            console.log("🔍 Fetching all reviews (no customerId filter)");
        }
        
        let Reviews = await Review.find(query)
            .populate('CustomerId', 'CustomerName CustomerEmail CustomerMob profilePicture')
            .populate({
                path: 'OrderId',
                select: 'OrderDate totalAmount paymentMethod OrderStatus deliveryAddress orderItems',
                populate: {
                    path: 'orderItems.dishId',
                    select: 'DishName'
                }
            })
            .sort({ ReviewDate: -1 }); // Sort by newest first
     
        console.log(`📝 Fetched ${Reviews.length} reviews${customerId ? ` for customer ${customerId}` : ''}`);
        res.status(200).json(Reviews)
    } catch (error){
        console.error("Error fetching reviews:", error.message);
        res.status(500).json(error)
    }
}

let deleteReview = async (req, res) => {
    try {
        const { id } = req.params;
        const deletedReview = await Review.findByIdAndDelete(id);
        
        if (!deletedReview) {
            return res.status(404).json({ message: "Review not found" });
        }
        
        res.status(200).json({ message: "Review deleted successfully", deletedReview });
    } catch (error) {
        res.status(500).json(error);
    }
}

let getReviewStats = async (req, res) => {
    try {
        const totalReviews = await Review.countDocuments();
        const averageRating = await Review.aggregate([
            {
                $group: {
                    _id: null,
                    averageRating: { $avg: "$Rating" }
                }
            }
        ]);
        
        const ratingDistribution = await Review.aggregate([
            {
                $group: {
                    _id: "$Rating",
                    count: { $sum: 1 }
                }
            },
            {
                $sort: { _id: 1 }
            }
        ]);
        
        res.status(200).json({
            totalReviews,
            averageRating: averageRating.length > 0 ? averageRating[0].averageRating : 0,
            ratingDistribution
        });
    } catch (error) {
        res.status(500).json(error);
    }
}

// let updateComment = async (req,res)=> {
//     try{
//         let UpdateComment = await Order.findByIdAndUpdate()

//     }
// }

export {addReview, displayReviews, deleteReview, getReviewStats}