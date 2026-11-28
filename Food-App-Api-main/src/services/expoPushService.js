import { Expo } from 'expo-server-sdk';

// Create a new Expo SDK client
const expo = new Expo();

/**
 * Send push notifications to multiple riders
 * @param {Array} riders - Array of rider objects with pushNotificationToken
 * @param {Object} notification - Notification data
 * @returns {Promise<{success: boolean, successCount: number, failureCount: number}>}
 */
export const sendPushNotifications = async (riders, notification) => {
    try {
        // Filter riders with valid push tokens
        const messages = [];

        for (const rider of riders) {
            const pushToken = rider.pushNotificationToken;

            // Skip if no token or invalid token
            if (!pushToken || !Expo.isExpoPushToken(pushToken)) {
                console.log(`⚠️ Invalid push token for rider: ${rider.name} (${rider._id})`);
                continue;
            }

            // Construct push notification message
            messages.push({
                to: pushToken,
                sound: 'default',
                title: notification.title || 'New Order Available',
                body: notification.body || 'A new order is ready for pickup',
                data: notification.data || {},
                priority: 'high',
                channelId: 'orders_v2', // Android notification channel
                badge: 1,
            });
        }

        if (messages.length === 0) {
            // console.log('⚠️ No valid push tokens found');
            return {
                success: false,
                successCount: 0,
                failureCount: 0,
                message: 'No valid push tokens'
            };
        }

        // console.log(`📤 Sending ${messages.length} push notifications...`);

        // Send notifications in chunks
        const chunks = expo.chunkPushNotifications(messages);
        const tickets = [];

        for (const chunk of chunks) {
            try {
                const ticketChunk = await expo.sendPushNotificationsAsync(chunk);
                tickets.push(...ticketChunk);
            } catch (error) {
                console.error('Error sending push notification chunk:', error);
            }
        }

        // Count successes and failures
        let successCount = 0;
        let failureCount = 0;

        for (const ticket of tickets) {
            if (ticket.status === 'ok') {
                successCount++;
            } else {
                failureCount++;
                console.error('Push notification error:', ticket.message);
            }
        }

        // console.log(`✅ Push notifications sent: ${successCount} success, ${failureCount} failed`);

        return {
            success: true,
            successCount,
            failureCount,
            tickets
        };

    } catch (error) {
        console.error('Error in sendPushNotifications:', error);
        return {
            success: false,
            successCount: 0,
            failureCount: 0,
            error: error.message
        };
    }
};

/**
 * Send push notification to a single rider
 * @param {Object} rider - Rider object with pushNotificationToken
 * @param {Object} notification - Notification data
 * @returns {Promise<{success: boolean}>}
 */
export const sendPushNotificationToRider = async (rider, notification) => {
    const result = await sendPushNotifications([rider], notification);
    return {
        success: result.successCount > 0,
        ...result
    };
};

/**
 * Validate if a push token is valid
 * @param {string} pushToken - Expo push token
 * @returns {boolean}
 */
export const isValidPushToken = (pushToken) => {
    return pushToken && Expo.isExpoPushToken(pushToken);
};
