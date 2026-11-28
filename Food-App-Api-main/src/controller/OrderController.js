import { Order } from "../models/OrderSchema.js";
import { Customer } from "../models/CustomerSchema.js";
import { RoomGuest } from "../models/RoomGuestSchema.js";
import Razorpay from 'razorpay';
let addOrder = async (req, res) => {
    try {
        console.log('📥 Received order creation request:', {
            body: req.body,
            headers: req.headers
        });
        if (req.body.paymentMethod === 'Razorpay') {
            console.log('🔍 Razorpay payment details:', {
                paymentMethod: req.body.paymentMethod,
                paymentDetails: req.body.paymentDetails,
                hasPaymentId: !!req.body.paymentDetails?.paymentId,
                paymentId: req.body.paymentDetails?.paymentId,
                orderId: req.body.paymentDetails?.orderId,
                method: req.body.paymentDetails?.method
            });
        }
        const { customerId, orderItems, totalAmount, paymentMethod, orderType = 'delivery', roomNumber, guestMobile, customerName } = req.body;
        console.log('📋 Extracted order data:', {
            customerId,
            customerIdType: typeof customerId,
            orderItemsCount: orderItems?.length,
            totalAmount,
            totalAmountType: typeof totalAmount,
            paymentMethod,
            orderType,
            roomNumber,
            guestMobile
        });
        if (orderType !== 'room' && !customerId) {
            console.log('❌ Missing customerId');
            return res.status(400).json({
                success: false,
                message: 'Customer ID is required for delivery orders'
            });
        }
        if (orderType === 'room') {
            if (!roomNumber || !guestMobile) {
                console.log('❌ Missing roomNumber or guestMobile for room order');
                return res.status(400).json({
                    success: false,
                    message: 'Room number and guest mobile are required for room orders'
                });
            }
            
            const activeGuest = await RoomGuest.findOne({ roomNumber, mobileNumber: guestMobile, status: "active" });
            if (!activeGuest) {
                console.log('❌ Invalid or expired room session for:', roomNumber, guestMobile);
                return res.status(401).json({
                    success: false,
                    message: 'Session expired or invalid room guest details. Please scan the QR code again.'
                });
            }
        }
        if (!orderItems || !Array.isArray(orderItems) || orderItems.length === 0) {
            console.log('❌ Invalid orderItems:', orderItems);
            return res.status(400).json({
                success: false,
                message: 'Order items are required and must be an array'
            });
        }
        if (!totalAmount || isNaN(totalAmount) || totalAmount <= 0) {
            console.log('❌ Invalid totalAmount:', totalAmount);
            return res.status(400).json({
                success: false,
                message: 'Total amount must be a positive number'
            });
        }
        if (!paymentMethod) {
            console.log('❌ Missing paymentMethod');
            return res.status(400).json({
                success: false,
                message: 'Payment method is required'
            });
        }
        if ((paymentMethod === 'Cash' || paymentMethod === 'Cash on Delivery') && totalAmount > 1000) {
            console.log('❌ Cash on delivery not allowed for orders above 1000:', { totalAmount, paymentMethod });
            return res.status(400).json({
                success: false,
                message: 'Sorry, cash on delivery is only available for orders up to ₹1000. Please choose an online payment method for higher amounts. Thank you for understanding!'
            });
        }
        if (paymentMethod === 'Razorpay') {
            const { paymentDetails } = req.body;
            if (!paymentDetails || !paymentDetails.paymentId) {
                console.log('❌ Missing payment details for Razorpay payment');
                return res.status(400).json({
                    success: false,
                    message: 'Payment details are required for Razorpay payments'
                });
            }
            try {
                console.log('🔍 Starting payment verification for order creation...');
                console.log('🔍 Payment details received:', {
                    paymentId: paymentDetails.paymentId,
                    orderId: paymentDetails.orderId,
                    method: paymentDetails.method
                });
                if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
                    console.error('❌ Razorpay API keys not found');
                    return res.status(500).json({
                        success: false,
                        message: 'Payment service not configured'
                    });
                }
                const razorpayInstance = new Razorpay({
                    key_id: process.env.RAZORPAY_KEY_ID,
                    key_secret: process.env.RAZORPAY_KEY_SECRET
                });
                console.log('🔍 Fetching payment from Razorpay...');
                const payment = await razorpayInstance.payments.fetch(paymentDetails.paymentId);
                console.log('🔍 Payment status check for order creation:', {
                    paymentId: payment.id,
                    status: payment.status,
                    captured: payment.captured
                });
                if (payment.status === 'captured') {
                    console.log('✅ Payment is captured - allowing order creation');
                } else if (payment.status === 'authorized' && payment.captured) {
                    console.log('✅ Payment is authorized and captured - allowing order creation');
                } else {
                    console.log('❌ Order creation blocked - payment not successful:', {
                        status: payment.status,
                        captured: payment.captured
                    });
                    return res.status(400).json({
                        success: false,
                        message: `Cannot create order - payment status: ${payment.status}`
                    });
                }
                console.log('✅ Payment validation successful for order creation');
            } catch (paymentError) {
                console.error('❌ Error verifying payment for order creation:', paymentError);
                console.error('❌ Payment error details:', {
                    name: paymentError.name,
                    message: paymentError.message,
                    code: paymentError.code,
                    statusCode: paymentError.statusCode,
                    error: paymentError.error
                });
                let errorMessage = 'Cannot create order - payment verification failed';
                if (paymentError.statusCode === 401) {
                    errorMessage = 'Cannot create order - payment authentication failed';
                } else if (paymentError.statusCode === 404) {
                    errorMessage = 'Cannot create order - payment not found';
                } else if (paymentError.message.includes('Network')) {
                    errorMessage = 'Cannot create order - network error during payment verification';
                }
                return res.status(400).json({
                    success: false,
                    message: errorMessage,
                    error: paymentError.message
                });
            }
        }
        let customer = null;
        if (orderType !== 'room') {
            try {
                customer = await Customer.findById(customerId);
                if (!customer) {
                    console.log('❌ Customer not found:', customerId);
                    return res.status(404).json({
                        success: false,
                        message: 'Customer not found'
                    });
                }
                console.log('✅ Customer found:', customer.CustomerName);

                if (customer.isBlock) {
                    console.log('❌ Customer is blocked:', customerId);
                    return res.status(403).json({
                        success: false,
                        message: 'Access denied. Your account is blocked.'
                    });
                }
            } catch (customerError) {
                console.log('❌ Error finding customer:', customerError.message);
                return res.status(400).json({
                    success: false,
                    message: 'Invalid customer ID format'
                });
            }
        } else {
             // For room orders, check active session
             const { RoomGuest } = await import('../models/RoomGuestSchema.js');
             const activeGuest = await RoomGuest.findOne({ mobileNumber: guestMobile, roomNumber, status: "active" });
             if (!activeGuest) {
                 return res.status(403).json({
                     success: false,
                     message: 'No active check-in found for this room and mobile number.'
                 });
             }
        }
        const orderData = {
            customerId: orderType === 'room' ? undefined : customerId,
            orderType,
            roomNumber: orderType === 'room' ? roomNumber : undefined,
            guestMobile: orderType === 'room' ? guestMobile : undefined,
            orderItems: orderItems.map(item => ({
                dishId: item.dishId,
                quantity: item.quantity,
                price: item.price,
                selectedVariant: item.selectedVariant,
                selectedVariants: item.selectedVariants,
                selectedAddons: item.selectedAddons
            })),
            totalAmount: Number(totalAmount),
            paymentMethod: paymentMethod,
            OrderStatus: 'placed',
            OrderDate: new Date(),
            deliveryAddress: req.body.deliveryAddress || {},
            specialInstructions: req.body.specialInstructions || '',
            guestName: customerName || null,
            statusTimestamps: {
                placed: new Date()
            }
        };
        if (req.body.charges) {
            orderData.charges = req.body.charges;
        }
        if (req.body.appliedCoupon) {
            orderData.appliedCoupon = req.body.appliedCoupon;
        }
        console.log('📝 Prepared order data:', orderData);
        const newOrder = new Order(orderData);
        console.log('🔄 Saving order to database...');
        const savedOrder = await newOrder.save();
        console.log('✅ Order saved successfully:', savedOrder._id);
        const populatedOrder = await Order.findById(savedOrder._id)
            .populate('customerId')
            .populate('orderItems.dishId');
        console.log('✅ Order populated and ready to return');
        if (global.io) {
            if (orderType !== 'room' && populatedOrder.customerId) {
                const customerRoom = `customer-${populatedOrder.customerId._id}`;
                global.io.to(customerRoom).emit('new-order-created', {
                    orderId: populatedOrder._id,
                    status: populatedOrder.OrderStatus,
                    estimatedDeliveryTime: populatedOrder.estimatedDeliveryTime,
                    message: 'Your order has been placed successfully!'
                });
            } else {
                const roomRoom = `room-${populatedOrder.roomNumber}`;
                global.io.to(roomRoom).emit('new-order-created', {
                    orderId: populatedOrder._id,
                    status: populatedOrder.OrderStatus,
                    estimatedDeliveryTime: populatedOrder.estimatedDeliveryTime,
                    message: 'Your order has been placed successfully!'
                });
            }
            
            global.io.to('admin-room').emit('new-order-created', {
                orderId: populatedOrder._id,
                customerName: orderType === 'room' ? `Room ${populatedOrder.roomNumber} (${populatedOrder.guestMobile})` : populatedOrder.customerId?.CustomerName,
                totalAmount: populatedOrder.totalAmount,
                status: populatedOrder.OrderStatus,
                estimatedDeliveryTime: populatedOrder.estimatedDeliveryTime,
                orderType: populatedOrder.orderType
            });
            console.log(`📡 Emitted new order notification`);
        }
        res.status(201).json({
            success: true,
            message: 'Order created successfully',
            order: populatedOrder
        });
    } catch (error) {
        console.error('❌ Error creating order:', error);
        if (error.name === 'ValidationError') {
            const validationErrors = Object.values(error.errors).map(err => err.message);
            console.log('❌ Validation errors:', validationErrors);
            return res.status(400).json({
                success: false,
                message: 'Validation error',
                errors: validationErrors
            });
        }
        if (error.code === 11000) {
            console.log('❌ Duplicate key error:', error.keyValue);
            return res.status(400).json({
                success: false,
                message: 'Order already exists'
            });
        }
        if (error.name === 'CastError') {
            console.log('❌ Cast error:', error.message);
            return res.status(400).json({
                success: false,
                message: 'Invalid data format'
            });
        }
        res.status(500).json({
            success: false,
            message: 'Error creating order',
            error: error.message
        });
    }
}
let displayOrder = async (req, res) => {
    try {
        const { customerId } = req.query;
        let query = {};
        if (customerId) {
            query.customerId = customerId;
            console.log(`🔍 Fetching orders for customer: ${customerId}`);
        }

        // Date filtering logic
        const { date, startDate, endDate } = req.query;
        if (date === 'today') {
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const tomorrow = new Date(today);
            tomorrow.setDate(tomorrow.getDate() + 1);
            query.OrderDate = { $gte: today, $lt: tomorrow };
            console.log("🔍 Fetching orders for today");
        } else if (startDate && endDate) {
            query.OrderDate = {
                $gte: new Date(startDate),
                $lte: new Date(endDate)
            };
            console.log(`🔍 Fetching orders between ${startDate} and ${endDate}`);
        } else if (!customerId) {
            console.log("🔍 Fetching all orders (no filters)");
        }

        let Orders = await Order.find(query)
            .populate('customerId')
            .populate('assignedRider') // Populate rider details
            .populate({
                path: 'orderItems.dishId',
                select: 'DishName DishPrice'
            })
            .sort({ OrderDate: -1 });
        console.log(`📋 Fetched ${Orders.length} orders${customerId ? ` for customer ${customerId}` : ''}`);
        res.status(200).json(Orders);
    } catch (error) {
        console.error("Error fetching orders:", error.message);
        res.status(500).json({ error: error.message });
    }
};
let updatestatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status, acceptedAt, cancellationReason } = req.body;
        console.log("Updating order:", id, "with status:", status, "acceptedAt:", acceptedAt, "cancellationReason:", cancellationReason);
        const updateData = {
            OrderStatus: status,
            [`statusTimestamps.${status}`]: new Date()
        };
        if (status === 'cancelled' && cancellationReason) {
            updateData.cancellationReason = cancellationReason;
        }
        switch (status) {
            case 'preparing':
                updateData.acceptedAt = new Date();
                break;
            case 'ready':
                updateData.readyAt = new Date();
                break;
            case 'dispatch':
                updateData.pickedUpAt = new Date();
                break;
            case 'delivered':
                updateData.deliveredAt = new Date();
                updateData.actualDeliveryTime = new Date();
                break;
            case 'cancelled':
                updateData.cancelledAt = new Date();
                break;
        }
        const updatedOrder = await Order.findByIdAndUpdate(
            id,
            updateData,
            { new: true }
        )
            .populate('customerId')
            .populate({
                path: 'orderItems.dishId',
                select: 'DishName DishPrice'
            });
        if (!updatedOrder) {
            console.log("Order not found:", id);
            return res.status(404).json({ message: 'Order not found' });
        }
        console.log("Updated order:", updatedOrder);
        if (global.io && updatedOrder.customerId) {
            const customerRoom = `customer-${updatedOrder.customerId._id}`;
            global.io.to(customerRoom).emit('order-status-updated', {
                orderId: updatedOrder._id,
                status: updatedOrder.OrderStatus,
                estimatedDeliveryTime: updatedOrder.estimatedDeliveryTime,
                statusTimestamps: updatedOrder.statusTimestamps,
                message: getStatusMessage(updatedOrder.OrderStatus)
            });
            global.io.to('admin-room').emit('order-status-updated', {
                orderId: updatedOrder._id,
                status: updatedOrder.OrderStatus,
                customerName: updatedOrder.customerId.CustomerName,
                estimatedDeliveryTime: updatedOrder.estimatedDeliveryTime,
                statusTimestamps: updatedOrder.statusTimestamps
            });
            console.log(`📡 Emitted order status update to customer ${updatedOrder.customerId._id} and admin`);

            // Notify all online riders when order becomes ready
            if (status === 'ready') {
                console.log(`🚴 Order ${id} is ready - notifying all online riders`);

                // Import Rider model dynamically to avoid circular dependency
                const { Rider } = await import('../models/RiderSchema.js');

                // Find all online riders
                const onlineRiders = await Rider.find({
                    riderStatus: 'online',
                    isAvailable: true
                });

                console.log(`📡 Found ${onlineRiders.length} online riders to notify`);

                if (onlineRiders.length > 0) {
                    const notificationData = {
                        orderId: updatedOrder._id,
                        customerName: updatedOrder.customerId.CustomerName,
                        customerPhone: updatedOrder.customerId.CustomerMob,
                        deliveryAddress: updatedOrder.deliveryAddress,
                        totalAmount: updatedOrder.totalAmount,
                        orderItems: updatedOrder.orderItems,
                        paymentMethod: updatedOrder.paymentMethod,
                        specialInstructions: updatedOrder.specialInstructions,
                        status: 'ready',
                        message: 'New order ready for pickup!',
                        timestamp: new Date()
                    };

                    // Send socket.io notifications to each online rider
                    onlineRiders.forEach(rider => {
                        const riderRoom = `rider-${rider._id}`;
                        global.io.to(riderRoom).emit('new-order-available', notificationData);
                        console.log(`📡 Emitted new-order-available to ${riderRoom}`);
                    });

                    // Send push notifications
                    try {
                        const { sendPushNotifications } = await import('../services/expoPushService.js');

                        const pushNotification = {
                            title: '🍽️ New Order Available!',
                            body: `Order from ${updatedOrder.customerId.CustomerName} - ₹${updatedOrder.totalAmount}`,
                            data: {
                                orderId: updatedOrder._id.toString(),
                                customerName: updatedOrder.customerId.CustomerName,
                                customerPhone: updatedOrder.customerId.CustomerMob,
                                deliveryAddress: updatedOrder.deliveryAddress,
                                totalAmount: updatedOrder.totalAmount,
                                orderItems: updatedOrder.orderItems,
                                paymentMethod: updatedOrder.paymentMethod,
                                specialInstructions: updatedOrder.specialInstructions,
                                status: 'ready',
                                restaurantName: 'New Regal Palace',
                                shortAddress: updatedOrder.deliveryAddress?.fullAddress || 'Delivery Address',
                                estimatedPayout: updatedOrder.totalAmount,
                                timestamp: new Date().toISOString()
                            }
                        };

                        const pushResult = await sendPushNotifications(onlineRiders, pushNotification);
                        console.log(`📱 Push notifications sent: ${pushResult.successCount} success, ${pushResult.failureCount} failed`);
                    } catch (pushError) {
                        console.error('❌ Error sending push notifications:', pushError);
                        // Don't fail the request if push notifications fail
                    }
                } else {
                    console.log('⚠️ No online riders found to notify');
                }
            }
        }

        // Update Rider status if order is delivered or cancelled
        if ((status === 'delivered' || status === 'cancelled') && updatedOrder.assignedRider) {
            const riderId = updatedOrder.assignedRider._id || updatedOrder.assignedRider;
            
            // Find if they have any remaining active orders
            const remainingActiveOrder = await Order.findOne({
                assignedRider: riderId,
                _id: { $ne: id },
                OrderStatus: { $in: ['preparing', 'ready', 'dispatch'] }
            });

            // Update rider's current order and status
            await Rider.findByIdAndUpdate(riderId, {
                currentOrderId: remainingActiveOrder ? remainingActiveOrder._id : null,
                riderStatus: 'online',
                isAvailable: true,
                ...(status === 'delivered' ? { $inc: { totalDeliveries: 1 } } : {})
            });
            console.log(`🏍️ Rider ${riderId} status updated to online/available after order ${status}`);
        }

        res.status(200).json(updatedOrder);
    } catch (error) {
        console.error('Error updating order status:', error);
        res.status(500).json({ message: 'Error updating order status', error: error.message });
    }
}
const getStatusMessage = (status) => {
    const messages = {
        'placed': 'Your order has been placed and is being confirmed',
        'preparing': 'Your order is being prepared in the kitchen',
        'ready': 'Your order is ready and waiting for pickup',
        'dispatch': 'Your order is out for delivery',
        'delivered': 'Your order has been delivered successfully',
        'cancelled': 'Your order has been cancelled'
    };
    return messages[status] || 'Order status updated';
};
let deleteOrder = async (req, res) => {
    try {
        const { orderId } = req.params;
        const order = await Order.findById(orderId).populate('customerId');
        if (!order) {
            return res.status(404).json({ message: 'Order not found' });
        }
        await order.remove();
        res.json({ message: 'Order deleted successfully' });
    } catch (error) {
        console.error('Error deleting order:', error);
        res.status(500).json({ message: 'Error deleting order', error: error.message });
    }
}
let countOrdersByCustomer = async (req, res) => {
    try {
        const { customerId } = req.params;
        if (!customerId) {
            return res.status(400).json({ success: false, message: 'Customer ID is required' });
        }
        const count = await Order.countDocuments({ customerId });
        res.json({ count });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Get orders assigned to a specific rider
let getOrdersByRider = async (req, res) => {
    try {
        const { riderId } = req.params;
        console.log(`🔍 Fetching orders for rider: ${riderId}`);

        if (!riderId) {
            return res.status(400).json({
                success: false,
                message: 'Rider ID is required'
            });
        }

        // Fetch orders assigned to this rider (using assignedRider field)
        const orders = await Order.find({
            assignedRider: riderId,
            OrderStatus: { $in: ['ready', 'dispatch'] } // Only ready and in-transit orders
        })
            .populate('customerId', 'CustomerName CustomerMob email') // Populate customer details
            .populate({
                path: 'orderItems.dishId',
                select: 'DishName DishPrice DishImage category'
            })
            .sort({ OrderDate: -1 });

        console.log(`📋 Found ${orders.length} orders for rider ${riderId}`);

        res.status(200).json({
            success: true,
            orders: orders
        });
    } catch (error) {
        console.error('Error fetching rider orders:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching rider orders',
            error: error.message
        });
    }
};

// Assign an order to a rider
let assignOrderToRider = async (req, res) => {
    try {
        const { orderId } = req.params;
        const { riderId } = req.body;

        console.log(`📦 Assigning order ${orderId} to rider ${riderId}`);

        if (!riderId) {
            return res.status(400).json({
                success: false,
                message: 'Rider ID is required'
            });
        }

        const updatedOrder = await Order.findByIdAndUpdate(
            orderId,
            {
                assignedRider: riderId, // Use assignedRider field
                OrderStatus: 'ready', // Set to ready when assigned to rider
                assignedAt: new Date(),
                'statusTimestamps.ready': new Date()
            },
            { new: true }
        )
            .populate('customerId', 'CustomerName CustomerMob email')
            .populate('assignedRider', 'name phone email pushNotificationToken')
            .populate({
                path: 'orderItems.dishId',
                select: 'DishName DishPrice DishImage category'
            });

        if (!updatedOrder) {
            console.log(`❌ Order not found: ${orderId}`);
            return res.status(404).json({
                success: false,
                message: 'Order not found'
            });
        }

        console.log(`✅ Order ${orderId} assigned to rider ${riderId}`);

        // Emit socket event to notify rider
        if (global.io) {
            const riderRoom = `rider-${riderId}`;
            const notificationData = {
                orderId: updatedOrder._id,
                customerName: updatedOrder.customerId.CustomerName,
                customerPhone: updatedOrder.customerId.CustomerMob,
                deliveryAddress: updatedOrder.deliveryAddress,
                totalAmount: updatedOrder.totalAmount,
                orderItems: updatedOrder.orderItems,
                paymentMethod: updatedOrder.paymentMethod,
                specialInstructions: updatedOrder.specialInstructions,
                status: updatedOrder.OrderStatus,
                message: 'New order assigned to you!',
                timestamp: new Date()
            };

            global.io.to(riderRoom).emit('order-assigned', notificationData);
            global.io.to(riderRoom).emit('new-order-available', notificationData);
            global.io.to(riderRoom).emit('new-order-notification', notificationData);

            try {
                const { sendPushNotifications } = await import('../services/expoPushService.js');
                const pushNotification = {
                    title: '🍽️ Order Assigned To You!',
                    body: `Order from ${updatedOrder.customerId.CustomerName} - ₹${updatedOrder.totalAmount}`,
                    data: {
                        ...notificationData,
                        orderId: updatedOrder._id.toString(),
                        restaurantName: 'New Regal Palace',
                        shortAddress: updatedOrder.deliveryAddress?.fullAddress || 'Delivery Address',
                        estimatedPayout: updatedOrder.totalAmount,
                        timestamp: new Date().toISOString()
                    }
                };
                
                await sendPushNotifications([updatedOrder.assignedRider], pushNotification);
            } catch (pushError) {
                console.error('❌ Error sending push notifications:', pushError);
            }

            // Also notify customer
            if (updatedOrder.customerId) {
                const customerRoom = `customer-${updatedOrder.customerId._id}`;
                global.io.to(customerRoom).emit('order-status-updated', {
                    orderId: updatedOrder._id,
                    status: updatedOrder.OrderStatus,
                    message: 'Your order is ready and assigned to a rider'
                });
            }

            console.log(`📡 Emitted order assignment notification to rider ${riderId}`);
        }

        res.status(200).json({
            success: true,
            message: 'Order assigned to rider successfully',
            order: updatedOrder
        });
    } catch (error) {
        console.error('Error assigning order to rider:', error);
        res.status(500).json({
            success: false,
            message: 'Error assigning order to rider',
            error: error.message
        });
    }
};

// Manually notify all online riders about an order (for unassigned or delayed orders)
let notifyRidersForOrder = async (req, res) => {
    try {
        const { orderId } = req.params;

        console.log(`📢 Manual notification request for order ${orderId}`);

        // Fetch the order with populated data
        const order = await Order.findById(orderId)
            .populate('customerId')
            .populate({
                path: 'orderItems.dishId',
                select: 'DishName DishPrice'
            });

        if (!order) {
            console.log(`❌ Order not found: ${orderId}`);
            return res.status(404).json({
                success: false,
                message: 'Order not found'
            });
        }

        // Check if order is in a valid status for rider notification
        if (!['ready', 'preparing'].includes(order.OrderStatus)) {
            return res.status(400).json({
                success: false,
                message: `Cannot notify riders for order with status: ${order.OrderStatus}`
            });
        }

        if (global.io) {
            // Import Rider model
            const { Rider } = await import('../models/RiderSchema.js');

            // Find all online riders
            const onlineRiders = await Rider.find({
                riderStatus: 'online',
                isAvailable: true
            });

            console.log(`📡 Notifying ${onlineRiders.length} online riders about order ${orderId}`);

            if (onlineRiders.length > 0) {
                const notificationData = {
                    orderId: order._id,
                    customerName: order.customerId.CustomerName,
                    customerPhone: order.customerId.CustomerMob,
                    deliveryAddress: order.deliveryAddress,
                    totalAmount: order.totalAmount,
                    orderItems: order.orderItems,
                    paymentMethod: order.paymentMethod,
                    specialInstructions: order.specialInstructions,
                    status: order.OrderStatus,
                    message: 'Order available for pickup!',
                    timestamp: new Date(),
                    isManualNotification: true
                };

                // Send to each online rider individually
                onlineRiders.forEach(rider => {
                    const riderRoom = `rider-${rider._id}`;
                    global.io.to(riderRoom).emit('new-order-available', notificationData);
                    global.io.to(riderRoom).emit('new-order-notification', notificationData);
                    console.log(`📡 Emitted new-order-available to ${riderRoom}`);
                });

                try {
                    const { sendPushNotifications } = await import('../services/expoPushService.js');
                    const pushNotification = {
                        title: '🍽️ New Order Available!',
                        body: `Order from ${order.customerId.CustomerName} - ₹${order.totalAmount}`,
                        data: {
                            ...notificationData,
                            orderId: order._id.toString(),
                            restaurantName: 'New Regal Palace',
                            shortAddress: order.deliveryAddress?.fullAddress || 'Delivery Address',
                            estimatedPayout: order.totalAmount,
                            timestamp: new Date().toISOString()
                        }
                    };
                    
                    await sendPushNotifications(onlineRiders, pushNotification);
                } catch (pushError) {
                    console.error('❌ Error sending push notifications:', pushError);
                }

                console.log(`✅ Manual notification sent to ${onlineRiders.length} riders for order ${orderId}`);

                res.status(200).json({
                    success: true,
                    message: `Notification sent to ${onlineRiders.length} online riders`,
                    ridersNotified: onlineRiders.length
                });
            } else {
                console.log('⚠️ No online riders found to notify');
                res.status(200).json({
                    success: true,
                    message: 'No online riders found to notify',
                    ridersNotified: 0
                });
            }
        } else {
            res.status(500).json({
                success: false,
                message: 'Socket.IO not available'
            });
        }
    } catch (error) {
        console.error('Error notifying riders:', error);
        res.status(500).json({
            success: false,
            message: 'Error notifying riders',
            error: error.message
        });
    }
};

// Unassign order from rider (for reassignment due to delay or other issues)
let unassignOrder = async (req, res) => {
    try {
        const { orderId } = req.params;
        const { reason } = req.body;

        console.log(`🔄 Unassigning order ${orderId}, reason: ${reason}`);

        const order = await Order.findById(orderId)
            .populate('customerId', 'CustomerName CustomerMob email')
            .populate({
                path: 'orderItems.dishId',
                select: 'DishName DishPrice DishImage category'
            });

        if (!order) {
            return res.status(404).json({
                success: false,
                message: 'Order not found'
            });
        }

        const previousRiderId = order.assignedRider; // Use assignedRider field

        // Update order - remove rider assignment and set back to ready
        const updatedOrder = await Order.findByIdAndUpdate(
            orderId,
            {
                $unset: { assignedRider: 1, assignedAt: 1 }, // Unset assignedRider field
                OrderStatus: 'ready',
                'statusTimestamps.ready': new Date(),
                unassignmentReason: reason || 'Reassignment requested',
                unassignedAt: new Date()
            },
            { new: true }
        )
            .populate('customerId', 'CustomerName CustomerMob email')
            .populate({
                path: 'orderItems.dishId',
                select: 'DishName DishPrice DishImage category'
            });

        console.log(`✅ Order ${orderId} unassigned from rider ${previousRiderId}`);

        if (global.io) {
            // Notify the previous rider that order was unassigned
            if (previousRiderId) {
                global.io.to(`rider-${previousRiderId}`).emit('order-unassigned', {
                    orderId: updatedOrder._id,
                    reason: reason || 'Order reassigned by restaurant',
                    message: 'This order has been unassigned from you'
                });
            }

            // Import Rider model
            const { Rider } = await import('../models/RiderSchema.js');

            // Find all online riders
            const onlineRiders = await Rider.find({
                riderStatus: 'online',
                isAvailable: true
            });

            console.log(`📡 Notifying ${onlineRiders.length} online riders about reassigned order ${orderId}`);

            // Notify all online riders about the available order
            global.io.to('riders-room').emit('new-order-available', {
                orderId: updatedOrder._id,
                customerName: updatedOrder.customerId.CustomerName,
                customerPhone: updatedOrder.customerId.CustomerMob,
                deliveryAddress: updatedOrder.deliveryAddress,
                totalAmount: updatedOrder.totalAmount,
                orderItems: updatedOrder.orderItems,
                paymentMethod: updatedOrder.paymentMethod,
                specialInstructions: updatedOrder.specialInstructions,
                status: 'ready',
                message: 'Order available for pickup (Reassigned)!',
                timestamp: new Date(),
                isReassignment: true
            });

            // Notify customer about the reassignment
            if (updatedOrder.customerId) {
                global.io.to(`customer-${updatedOrder.customerId._id}`).emit('order-status-updated', {
                    orderId: updatedOrder._id,
                    status: 'ready',
                    message: 'Your order is being reassigned to a new rider'
                });
            }

            // Notify admin
            global.io.to('admin-room').emit('order-unassigned', {
                orderId: updatedOrder._id,
                previousRiderId,
                reason: reason || 'Reassignment requested'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Order unassigned and notifications sent to riders',
            order: updatedOrder
        });
    } catch (error) {
        console.error('Error unassigning order:', error);
        res.status(500).json({
            success: false,
            message: 'Error unassigning order',
            error: error.message
        });
    }
};


const updatePaymentStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { paymentStatus } = req.body;
        
        const updatedOrder = await Order.findByIdAndUpdate(
            id,
            { paymentStatus },
            { new: true }
        );

        if (!updatedOrder) {
            return res.status(404).json({ error: "Order not found" });
        }

        global.io.to('admin-room').emit('order-payment-updated', {
            orderId: updatedOrder._id,
            paymentStatus: updatedOrder.paymentStatus
        });

        res.status(200).json(updatedOrder);
    } catch (error) {
        console.error("Error updating payment status:", error);
        res.status(500).json({ error: error.message });
    }
};

export { addOrder, deleteOrder, displayOrder, updatestatus, countOrdersByCustomer, getOrdersByRider, assignOrderToRider, notifyRidersForOrder, unassignOrder, updatePaymentStatus };
