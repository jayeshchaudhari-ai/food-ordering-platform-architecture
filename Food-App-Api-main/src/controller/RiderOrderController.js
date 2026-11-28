import { Rider } from '../models/RiderSchema.js';
import { Order } from '../models/OrderSchema.js';
import { RiderOrderNotification } from '../models/RiderOrderNotificationSchema.js';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'rider-secret-key';

// Get available orders - orders ready for dispatch
export const getAvailableOrders = async (req, res) => {
  try {
    const riderId = req.user?.id;
    if (!riderId) return res.status(401).json({ message: 'Unauthorized' });

    // Get rider's current location
    const rider = await Rider.findById(riderId);
    if (!rider) return res.status(404).json({ message: 'Rider not found' });

    // Get all pending order notifications for this rider
    const notifications = await RiderOrderNotification.find({
      'notifiedRiders.riderId': riderId,
      status: { $in: ['pending', 'notified'] }
    }).populate('orderId').sort({ createdAt: -1 });

    const availableOrders = notifications.map(notif => ({
      notificationId: notif._id,
      orderId: notif.orderId._id,
      customerName: notif.orderDetails.customerName,
      customerPhone: notif.orderDetails.customerPhone,
      shortAddress: notif.orderDetails.shortAddress,
      fullAddress: notif.orderDetails.fullAddress,
      estimatedPayout: notif.orderDetails.estimatedPayout,
      deliveryCharge: notif.orderDetails.deliveryCharge,
      estimatedDeliveryDuration: notif.orderDetails.estimatedDeliveryDuration,
      pickupDistance: notif.orderDetails.pickupDistance,
      deliveryDistance: notif.orderDetails.deliveryDistance,
      itemCount: notif.orderDetails.itemCount,
      totalAmount: notif.orderDetails.totalAmount,
      restaurantName: notif.orderDetails.restaurantName,
      notifiedAt: notif.createdAt,
      expiresAt: notif.expiresAt,
      coordinates: {
        delivery: notif.orderDetails.deliveryCoordinates,
        restaurant: notif.orderDetails.restaurantLocation
      }
    }));

    res.status(200).json({
      success: true,
      orders: availableOrders,
      totalAvailable: availableOrders.length
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch available orders', error: err.message });
  }
};

// Get rider's active orders (accepted but not delivered)
export const getMyActiveOrders = async (req, res) => {
  try {
    const riderId = req.user?.id;
    if (!riderId) return res.status(401).json({ message: 'Unauthorized' });

    const activeOrders = await Order.find({
      assignedRider: riderId,
      OrderStatus: { $in: ['preparing', 'ready', 'dispatch'] }
    })
      .populate('customerId', 'CustomerName CustomerMob email') // Use correct field names
      .populate({
        path: 'orderItems.dishId',
        select: 'DishName DishPrice DishImage category'
      })
      .sort({ OrderDate: -1 });

    res.status(200).json({
      success: true,
      orders: activeOrders
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch active orders', error: err.message });
  }
};

// Accept an order
export const acceptOrder = async (req, res) => {
  try {
    const riderId = req.user?.id;
    const { orderId, notificationId } = req.body;

    if (!riderId || !orderId) {
      return res.status(400).json({ message: 'Rider ID and Order ID are required' });
    }

    // Find the order
    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    // Check if order is still available (not already assigned)
    if (order.assignedRider) {
      console.log('Order already assigned:', order.assignedRider);
      return res.status(409).json({ message: 'Order already assigned to another rider' });
    }

    // Check how many active orders they currently have
    const activeOrdersCount = await Order.countDocuments({
      assignedRider: riderId,
      OrderStatus: { $in: ['preparing', 'ready', 'dispatch'] }
    });

    if (activeOrdersCount >= 2) {
      return res.status(400).json({ message: 'You can only accept up to 2 orders at a time' });
    }

    console.log('Assigning order', orderId, 'to rider', riderId);

    // Update order with rider assignment
    order.assignedRider = riderId;
    // order.OrderStatus = 'dispatch'; // REMOVED: Status should remain 'ready' until picked up
    const savedOrder = await order.save();
    console.log('Order saved with assignedRider:', savedOrder.assignedRider);

    const isBusy = (activeOrdersCount + 1) >= 2;

    // Update rider's current order
    await Rider.findByIdAndUpdate(riderId, {
      currentOrderId: orderId,
      riderStatus: isBusy ? 'busy' : 'online',
      isAvailable: !isBusy
    });

    // Update notification status
    if (notificationId) {
      await RiderOrderNotification.findByIdAndUpdate(
        notificationId,
        {
          status: 'accepted',
          acceptedRiderId: riderId,
          acceptedAt: new Date(),
          'notifiedRiders.$[elem].actionTaken': 'accepted',
          'notifiedRiders.$[elem].actionTakenAt': new Date()
        },
        { arrayFilters: [{ 'elem.riderId': riderId }] }
      );
    }

    // Emit socket event to inform dashboard that order is assigned
    if (global.io) {
      global.io.to('admin-room').emit('order-accepted-by-rider', {
        orderId: orderId,
        riderId: riderId,
        timestamp: new Date()
      });

      // Notify other riders that order is taken
      global.io.to('riders-room').emit('order-taken', {
        orderId: orderId,
        riderId: riderId
      });
    }

    res.status(200).json({
      success: true,
      message: 'Order accepted successfully',
      order: {
        orderId: order._id,
        status: order.OrderStatus,
        assignedRider: riderId
      }
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to accept order', error: err.message });
  }
};

// Decline an order
export const declineOrder = async (req, res) => {
  try {
    const riderId = req.user?.id;
    const { orderId, notificationId, reason } = req.body;

    if (!riderId || !orderId) {
      return res.status(400).json({ message: 'Rider ID and Order ID are required' });
    }

    // Update notification with rejection
    if (notificationId) {
      await RiderOrderNotification.findByIdAndUpdate(
        notificationId,
        {
          'notifiedRiders.$[elem].actionTaken': 'rejected',
          'notifiedRiders.$[elem].actionTakenAt': new Date()
        },
        { arrayFilters: [{ 'elem.riderId': riderId }] }
      );
    }

    res.status(200).json({
      success: true,
      message: 'Order declined successfully',
      orderId: orderId
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to decline order', error: err.message });
  }
};

// Update order status (pickup/delivery)
export const updateOrderStatus = async (req, res) => {
  try {
    const riderId = req.user?.id;
    const { orderId, newStatus, deliveryCoordinates } = req.body;

    if (!riderId || !orderId || !newStatus) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    // Find order and verify it belongs to this rider
    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    if (order.assignedRider.toString() !== riderId) {
      return res.status(403).json({ message: 'Unauthorized: This order is not assigned to you' });
    }

    // Update order status
    order.OrderStatus = newStatus;

    if (newStatus === 'dispatch') {
      order.pickedUpAt = new Date();
    } else if (newStatus === 'delivered') {
      order.deliveredAt = new Date();
      
      // Find if they have any remaining active orders
      const remainingActiveOrder = await Order.findOne({
        assignedRider: riderId,
        _id: { $ne: orderId },
        OrderStatus: { $in: ['preparing', 'ready', 'dispatch'] }
      });

      // Update rider's current order and status
      await Rider.findByIdAndUpdate(riderId, {
        currentOrderId: remainingActiveOrder ? remainingActiveOrder._id : null,
        riderStatus: 'online',
        isAvailable: true, // Mark as available immediately
        $inc: { totalDeliveries: 1 }
      });
    }

    await order.save();

    // Emit socket event to inform customer about delivery status
    if (global.io && order.customerId) {
      global.io.to(`customer-${order.customerId}`).emit('order-status-updated', {
        orderId: orderId,
        status: newStatus,
        timestamp: new Date(),
        riderName: (await Rider.findById(riderId)).name,
        riderPhone: (await Rider.findById(riderId)).phone
      });
    }

    res.status(200).json({
      success: true,
      message: `Order status updated to ${newStatus}`,
      order: {
        orderId: order._id,
        status: order.OrderStatus,
        updatedAt: new Date()
      }
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to update order status', error: err.message });
  }
};

// Get rider's earnings and stats
export const getRiderEarnings = async (req, res) => {
  try {
    const riderId = req.user?.id;
    if (!riderId) return res.status(401).json({ message: 'Unauthorized' });

    const rider = await Rider.findById(riderId);
    if (!rider) return res.status(404).json({ message: 'Rider not found' });

    // Get completed deliveries
    const completedOrders = await Order.find({
      assignedRider: riderId,
      OrderStatus: 'delivered'
    });

    const earnings = completedOrders.reduce((sum, order) => sum + (order.charges?.deliveryCharge || 0), 0);

    res.status(200).json({
      success: true,
      earnings: {
        totalEarnings: rider.totalEarnings,
        todayEarnings: earnings, // This would need date filtering for actual today
        totalDeliveries: rider.totalDeliveries,
        rating: rider.rating,
        acceptanceRate: rider.acceptanceRate,
        completedOrders: completedOrders.length
      }
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch earnings', error: err.message });
  }
};

// Update rider's availability status
export const updateRiderStatus = async (req, res) => {
  try {
    const riderId = req.user?.id;
    const { isAvailable, riderStatus, currentLocation } = req.body;

    if (!riderId) return res.status(401).json({ message: 'Unauthorized' });

    const updateData = {
      lastLocationUpdate: new Date(),
      lastOnlineTime: new Date()
    };

    if (isAvailable !== undefined) updateData.isAvailable = isAvailable;
    if (riderStatus) updateData.riderStatus = riderStatus;
    if (currentLocation) {
      updateData.currentLocation = {
        type: 'Point',
        coordinates: [currentLocation.longitude, currentLocation.latitude]
      };
    }

    const rider = await Rider.findByIdAndUpdate(riderId, updateData, { new: true });

    res.status(200).json({
      success: true,
      message: 'Rider status updated successfully',
      rider: {
        id: rider._id,
        isAvailable: rider.isAvailable,
        riderStatus: rider.riderStatus,
        currentLocation: rider.currentLocation
      }
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to update rider status', error: err.message });
  }
};

// Get order details with full information
export const getOrderDetails = async (req, res) => {
  try {
    const riderId = req.user?.id;
    const { orderId } = req.params;

    if (!riderId) return res.status(401).json({ message: 'Unauthorized' });

    const order = await Order.findById(orderId)
      .populate('customerId', 'CustomerName CustomerMob email') // Use correct field names
      .populate('assignedRider', 'name phone vehicleNumber rating')
      .populate({
        path: 'orderItems.dishId',
        select: 'DishName DishPrice DishImage category'
      });

    if (!order) return res.status(404).json({ message: 'Order not found' });

    // Check authorization - allow if assigned to this rider OR if order is not yet assigned
    if (order.assignedRider && order.assignedRider._id.toString() !== riderId) {
      return res.status(403).json({ message: 'Unauthorized to view this order' });
    }

    res.status(200).json({
      success: true,
      order: {
        orderId: order._id,
        customerId: {
          CustomerName: order.customerId?.CustomerName,
          CustomerMob: order.customerId?.CustomerMob,
          email: order.customerId?.email
        },
        customerName: order.customerId?.CustomerName, // Also include flat fields for easier access
        customerPhone: order.customerId?.CustomerMob,
        deliveryAddress: order.deliveryAddress,
        orderItems: order.orderItems, // Send full orderItems array with populated dishId
        items: order.orderItems, // Also send as 'items' for backward compatibility
        totalAmount: order.totalAmount,
        charges: order.charges,
        status: order.OrderStatus,
        OrderStatus: order.OrderStatus, // Also send as OrderStatus
        estimatedDeliveryTime: order.estimatedDeliveryTime,
        specialInstructions: order.specialInstructions,
        createdAt: order.OrderDate,
        assignedRider: order.assignedRider,
        paymentMethod: order.paymentMethod // Add paymentMethod to response
      }
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch order details', error: err.message });
  }
};

// Get rider's order history
export const getOrderHistory = async (req, res) => {
  try {
    const riderId = req.user?.id;
    if (!riderId) return res.status(401).json({ message: 'Unauthorized' });

    const history = await Order.find({
      assignedRider: riderId,
      OrderStatus: { $nin: ['preparing', 'ready', 'dispatch'] }
    })
      .populate('customerId', 'CustomerName CustomerMob email')
      .populate({
        path: 'orderItems.dishId',
        select: 'DishName DishPrice DishImage category'
      })
      .sort({ OrderDate: -1 });

    res.status(200).json({
      success: true,
      orders: history
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch order history', error: err.message });
  }
};
