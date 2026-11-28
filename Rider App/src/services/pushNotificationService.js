import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform, Alert, Linking } from 'react-native';
import Constants from 'expo-constants';

// Configure notification behavior
Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
    }),
});

/**
 * Request notification permissions from the user
 * @returns {Promise<{success: boolean, token?: string, message?: string}>}
 */
export const requestNotificationPermissions = async () => {
    try {
        // Check if running on physical device
        if (!Device.isDevice) {
            // console.log('⚠️ Push notifications only work on physical devices');
            return {
                success: false,
                message: 'Push notifications only work on physical devices'
            };
        }

        // Get current permission status
        const { status: existingStatus } = await Notifications.getPermissionsAsync();
        let finalStatus = existingStatus;

        // Request permission if not already granted
        if (existingStatus !== 'granted') {
            const { status } = await Notifications.requestPermissionsAsync();
            finalStatus = status;
        }

        // Handle permission denied
        if (finalStatus !== 'granted') {
            // console.log('❌ Notification permission denied');

            Alert.alert(
                'Notifications Required',
                'Please enable notifications in your device settings to receive order alerts even when the app is closed.',
                [
                    { text: 'Cancel', style: 'cancel' },
                    {
                        text: 'Open Settings',
                        onPress: () => {
                            if (Platform.OS === 'ios') {
                                Linking.openURL('app-settings:');
                            } else {
                                Linking.openSettings();
                            }
                        }
                    }
                ]
            );

            return {
                success: false,
                message: 'Notification permission denied'
            };
        }

        // Get push notification token
        const token = await getExpoPushToken();

        if (!token) {
            return {
                success: false,
                message: 'Failed to get push notification token'
            };
        }

        // console.log('✅ Notification permissions granted');
        // console.log('📱 Push Token:', token);

        return {
            success: true,
            token: token
        };

    } catch (error) {
        console.error('Error requesting notification permissions:', error);
        return {
            success: false,
            message: error.message
        };
    }
};

/**
 * Get Expo push notification token
 * @returns {Promise<string|null>}
 */
export const getExpoPushToken = async () => {
    try {
        const projectId = Constants.expoConfig?.extra?.eas?.projectId || Constants.easConfig?.projectId || 'f453a8a8-4212-41fd-9532-a82180809e3f';

        if (!projectId) {
            console.error('❌ No project ID found in app.json');
            return null;
        }

        const token = await Notifications.getExpoPushTokenAsync({
            projectId: projectId
        });

        return token.data;
    } catch (error) {
        console.error('Error getting push token:', error);
        return null;
    }
};

/**
 * Configure notification channels for Android
 */
export const configureNotificationChannels = async () => {
    if (Platform.OS === 'android') {
        try {
            // Create high-priority channel for order notifications
            await Notifications.setNotificationChannelAsync('orders_v3', {
                name: 'Order Notifications',
                importance: Notifications.AndroidImportance.MAX,
                vibrationPattern: [0, 250, 250, 250],
                lightColor: '#FF9800',
                sound: 'notification.mp3', // Custom sound file
                enableVibrate: true,
                showBadge: true,
                lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
            });

            // console.log('✅ Android notification channels configured');
        } catch (error) {
            console.error('Error configuring notification channels:', error);
        }
    }
};

/**
 * Add notification received listener (when app is in foreground)
 * @param {Function} callback - Function to call when notification is received
 * @returns {Subscription}
 */
export const addNotificationReceivedListener = (callback) => {
    return Notifications.addNotificationReceivedListener(callback);
};

/**
 * Add notification response listener (when user taps notification)
 * @param {Function} callback - Function to call when notification is tapped
 * @returns {Subscription}
 */
export const addNotificationResponseListener = (callback) => {
    return Notifications.addNotificationResponseReceivedListener(callback);
};

/**
 * Schedule a local notification (for testing)
 * @param {Object} notification - Notification content
 */
export const scheduleLocalNotification = async (notification) => {
    try {
        await Notifications.scheduleNotificationAsync({
            content: {
                title: notification.title || 'New Order Available',
                body: notification.body || 'A new order is ready for pickup',
                data: notification.data || {},
                sound: 'notification.mp3',
                priority: Notifications.AndroidNotificationPriority.MAX,
                categoryIdentifier: 'order',
            },
            trigger: null, // Show immediately
        });
    } catch (error) {
        console.error('Error scheduling notification:', error);
    }
};

/**
 * Cancel all scheduled notifications
 */
export const cancelAllNotifications = async () => {
    try {
        await Notifications.cancelAllScheduledNotificationsAsync();
        // console.log('✅ All notifications cancelled');
    } catch (error) {
        console.error('Error cancelling notifications:', error);
    }
};

/**
 * Get notification badge count
 * @returns {Promise<number>}
 */
export const getBadgeCount = async () => {
    try {
        return await Notifications.getBadgeCountAsync();
    } catch (error) {
        console.error('Error getting badge count:', error);
        return 0;
    }
};

/**
 * Set notification badge count
 * @param {number} count - Badge count
 */
export const setBadgeCount = async (count) => {
    try {
        await Notifications.setBadgeCountAsync(count);
    } catch (error) {
        console.error('Error setting badge count:', error);
    }
};

/**
 * Clear notification badge
 */
export const clearBadge = async () => {
    try {
        await Notifications.setBadgeCountAsync(0);
    } catch (error) {
        console.error('Error clearing badge:', error);
    }
};

/**
 * Initialize push notifications
 * - Request permissions
 * - Configure channels
 * - Get push token
 * @returns {Promise<{success: boolean, token?: string}>}
 */
export const initializePushNotifications = async () => {
    try {
        // console.log('🔔 Initializing push notifications...');

        // Configure notification channels (Android)
        await configureNotificationChannels();

        // Request permissions and get token
        const result = await requestNotificationPermissions();

        return result;
    } catch (error) {
        console.error('Error initializing push notifications:', error);
        return {
            success: false,
            message: error.message
        };
    }
};
