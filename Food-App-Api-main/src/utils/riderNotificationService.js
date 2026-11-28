import { RiderOrderNotification } from '../models/RiderOrderNotificationSchema.js';
import { Rider } from '../models/RiderSchema.js';

/**
 * Notifies available riders about a new order
 * @param {Object} order - Order object with full details
 * @param {Object} io - Socket.IO instance
 * @returns {Promise<Object>} Notification record created
 */
export const notifyAvailableRiders = async (order, io) => {
  try {
    // First, try to find riders without active orders (prioritize free riders)
    let availableRiders = await Rider.find({
      isAvailable: true,
      riderStatus: { $in: ['online'] },
      currentOrderId: null, // No active delivery
      isBlocked: false,
      documentsVerified: true
    });

    // If no free riders, then include riders with active orders as fallback
    if (availableRiders.length === 0) {
      // console.log('⚠️ No free riders available, checking all online riders...');
      availableRiders = await Rider.find({
        isAvailable: true,
        riderStatus: { $in: ['online'] },
        isBlocked: false,
        documentsVerified: true
      });
    }

    if (availableRiders.length === 0) {
      // console.log('⚠️ No available riders for order:', order._id);
      return null;
    }

    // console.log(`📢 Found ${availableRiders.length} available riders (prioritizing free riders)`);


    // Prepare notification data
    const shortAddress = `${order.deliveryAddress.street}, ${order.deliveryAddress.city}`;
    const estimatedPayout = order.charges?.deliveryCharge || 0;

    // Calculate distances (you can integrate with Google Maps API for actual distances)
    const pickupDistance = Math.random() * 5 + 1; // Placeholder: 1-6 km
    const deliveryDistance = Math.random() * 10 + 2; // Placeholder: 2-12 km
    const estimatedDeliveryDuration = Math.ceil((deliveryDistance / 20) * 60 + 5); // Rough estimate: 5 + (distance/20)*60

    // Create notification record
    const notificationDuration = 120; // 2 minutes
    const expiresAt = new Date(Date.now() + notificationDuration * 1000);

    const notification = await RiderOrderNotification.create({
      orderId: order._id,
      orderDetails: {
        customerId: order.customerId,
        customerName: order.customerId.name || 'Customer',
        customerPhone: order.customerId.phone || '',
        shortAddress: shortAddress,
        fullAddress: order.deliveryAddress.fullAddress,
        deliveryCoordinates: {
          lat: order.deliveryAddress.coordinates?.lat || 0,
          lng: order.deliveryAddress.coordinates?.lng || 0
        },
        estimatedPayout: estimatedPayout,
        deliveryCharge: order.charges?.deliveryCharge || 0,
        estimatedDeliveryDuration: estimatedDeliveryDuration,
        restaurantLocation: {
          lat: 0, // Should get from restaurant data
          lng: 0
        },
        restaurantName: 'Restaurant', // Should get from order
        pickupDistance: pickupDistance,
        deliveryDistance: deliveryDistance,
        itemCount: order.orderItems?.length || 0,
        totalAmount: order.totalAmount || 0
      },
      status: 'notified',
      notifiedRiders: availableRiders.map(rider => ({
        riderId: rider._id,
        notifiedAt: new Date(),
        viewed: false,
        actionTaken: 'none'
      })),
      expiresAt: expiresAt,
      notificationDuration: notificationDuration
    });

    // Send socket notification to all available riders
    if (io) {
      const notificationPayload = {
        notificationId: notification._id,
        orderId: order._id,
        orderDetails: {
          customerName: notification.orderDetails.customerName,
          customerPhone: notification.orderDetails.customerPhone,
          shortAddress: notification.orderDetails.shortAddress,
          estimatedPayout: notification.orderDetails.estimatedPayout,
          deliveryCharge: notification.orderDetails.deliveryCharge,
          estimatedDeliveryDuration: notification.orderDetails.estimatedDeliveryDuration,
          pickupDistance: notification.orderDetails.pickupDistance,
          deliveryDistance: notification.orderDetails.deliveryDistance,
          itemCount: notification.orderDetails.itemCount,
          totalAmount: notification.orderDetails.totalAmount
        },
        expiresAt: expiresAt,
        expiresIn: notificationDuration // in seconds
      };

      // Send to all riders in riders-room
      io.to('riders-room').emit('new-order-notification', notificationPayload);

      // Also send to individual rider rooms for personal notification
      availableRiders.forEach(rider => {
        io.to(`rider-${rider._id}`).emit('new-order-notification', notificationPayload);
      });

      // console.log(`📢 Order notification sent to ${availableRiders.length} riders for order ${order._id}`);

      // --- SEND EXPO PUSH NOTIFICATIONS ---
      try {
        const { Expo } = await import('expo-server-sdk');
        let expo = new Expo();
        let messages = [];

        for (let rider of availableRiders) {
          // Check if rider has a valid push token
          if (!rider.pushNotificationToken || !Expo.isExpoPushToken(rider.pushNotificationToken)) {
            console.log(`⚠️ Rider ${rider._id} has no valid push token`);
            continue;
          }

          messages.push({
            to: rider.pushNotificationToken,
            sound: 'default',
            title: 'New Order Available! 🍔',
            body: `New order from New Regal Palace ($${notification.orderDetails.totalAmount}) - ${notification.orderDetails.shortAddress}`,
            data: {
              orderId: order._id,
              notificationId: notification._id,
              type: 'new_order'
            },
            channelId: 'orders_v3', // Important for Android channel
            priority: 'high',
            badge: 1
          });
        }

        if (messages.length > 0) {
          let chunks = Expo.chunkPushNotifications(messages);
          for (let chunk of chunks) {
            try {
              let ticketChunk = await expo.sendPushNotificationsAsync(chunk);
              console.log('📨 Push notifications sent:', ticketChunk);
            } catch (error) {
              console.error('❌ Error sending push notification chunk:', error);
            }
          }
        }
      } catch (pushError) {
        console.error('❌ Error in push notification logic:', pushError);
      }
      // ------------------------------------
    }

    return notification;
  } catch (err) {
    console.error('❌ Error notifying riders:', err.message);
    throw err;
  }
};

/**
 * Mark notification as viewed by rider
 */
export const markNotificationViewed = async (notificationId, riderId) => {
  try {
    const result = await RiderOrderNotification.findByIdAndUpdate(
      notificationId,
      {
        'notifiedRiders.$[elem].viewed': true,
        'notifiedRiders.$[elem].viewedAt': new Date()
      },
      { arrayFilters: [{ 'elem.riderId': riderId }], new: true }
    );
    return result;
  } catch (err) {
    console.error('❌ Error marking notification as viewed:', err.message);
    throw err;
  }
};

/**
 * Clean up expired notifications
 */
export const cleanupExpiredNotifications = async () => {
  try {
    const result = await RiderOrderNotification.deleteMany({
      status: { $in: ['pending', 'notified'] },
      expiresAt: { $lt: new Date() }
    });
    // console.log(`🧹 Cleaned up ${result.deletedCount} expired notifications`);
    return result;
  } catch (err) {
    console.error('❌ Error cleaning up expired notifications:', err.message);
    throw err;
  }
};

/**
 * Get notification statistics
 */
export const getNotificationStats = async () => {
  try {
    const stats = await RiderOrderNotification.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);
    return stats;
  } catch (err) {
    console.error('❌ Error getting notification stats:', err.message);
    throw err;
  }
};
