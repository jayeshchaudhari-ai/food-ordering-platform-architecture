import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import * as BackgroundFetch from 'expo-background-fetch';
import { Alert, Platform } from 'react-native';

const LOCATION_TASK_NAME = 'background-location-task';
const BACKGROUND_FETCH_TASK = 'background-fetch-task';

// Request location permissions
export const requestLocationPermissions = async () => {
    try {
        // Request foreground location permission
        const { status: foregroundStatus } = await Location.requestForegroundPermissionsAsync();

        if (foregroundStatus !== 'granted') {
            Alert.alert(
                'Location Permission Required',
                'Please enable location access to receive order alerts and track deliveries.',
                [{ text: 'OK' }]
            );
            return { success: false, message: 'Foreground location permission denied' };
        }

        // Request background location permission (Android 10+, iOS)
        const { status: backgroundStatus } = await Location.requestBackgroundPermissionsAsync();

        if (backgroundStatus !== 'granted') {
            Alert.alert(
                'Background Location Required',
                'To receive order alerts even when the app is closed, please enable "Allow all the time" for location access in your device settings.',
                [
                    { text: 'Cancel', style: 'cancel' },
                    {
                        text: 'Open Settings',
                        onPress: () => {
                            if (Platform.OS === 'ios') {
                                Location.enableNetworkProviderAsync();
                            }
                        }
                    }
                ]
            );
            return { success: false, message: 'Background location permission denied' };
        }

        // console.log('✅ Location permissions granted');
        return { success: true, message: 'All permissions granted' };
    } catch (error) {
        console.error('❌ Error requesting location permissions:', error);
        return { success: false, message: error.message };
    }
};

// Check if location permissions are granted
export const checkLocationPermissions = async () => {
    try {
        const { status: foregroundStatus } = await Location.getForegroundPermissionsAsync();
        const { status: backgroundStatus } = await Location.getBackgroundPermissionsAsync();

        return {
            foreground: foregroundStatus === 'granted',
            background: backgroundStatus === 'granted',
            allGranted: foregroundStatus === 'granted' && backgroundStatus === 'granted'
        };
    } catch (error) {
        console.error('❌ Error checking location permissions:', error);
        return { foreground: false, background: false, allGranted: false };
    }
};

// Get current location
export const getCurrentLocation = async () => {
    try {
        const location = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.High,
        });

        return {
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
            accuracy: location.coords.accuracy,
            timestamp: location.timestamp
        };
    } catch (error) {
        console.error('❌ Error getting current location:', error);
        return null;
    }
};

// Define background location task
TaskManager.defineTask(LOCATION_TASK_NAME, async ({ data, error }) => {
    if (error) {
        console.error('❌ Background location task error:', error);
        return;
    }

    if (data) {
        const { locations } = data;
        const location = locations[0];

        if (location) {
            // console.log('📍 Background location update:', {
            //     latitude: location.coords.latitude,
            //     longitude: location.coords.longitude,
            //     timestamp: new Date(location.timestamp).toISOString()
            // });

            // TODO: Send location to server
            // You can use AsyncStorage to get rider ID and token, then send to API
            // Example:
            // const riderId = await AsyncStorage.getItem('riderId');
            // const token = await AsyncStorage.getItem('riderToken');
            // await api.post('/rider/location', { riderId, location: location.coords });
        }
    }
});

// Start background location tracking
export const startBackgroundLocationTracking = async () => {
    try {
        const permissions = await checkLocationPermissions();

        if (!permissions.allGranted) {
            // console.log('⚠️ Location permissions not granted, cannot start background tracking');
            return { success: false, message: 'Permissions not granted' };
        }

        const isTaskDefined = await TaskManager.isTaskDefined(LOCATION_TASK_NAME);
        if (!isTaskDefined) {
            // console.log('⚠️ Background location task not defined');
            return { success: false, message: 'Task not defined' };
        }

        await Location.startLocationUpdatesAsync(LOCATION_TASK_NAME, {
            accuracy: Location.Accuracy.Balanced,
            timeInterval: 30000, // Update every 30 seconds
            distanceInterval: 50, // Update every 50 meters
            foregroundService: {
                notificationTitle: 'New Regal Palace Rider',
                notificationBody: 'Tracking your location for order deliveries',
                notificationColor: '#007AFF',
            },
            pausesUpdatesAutomatically: false,
            showsBackgroundLocationIndicator: true,
        });

        // console.log('✅ Background location tracking started');
        return { success: true, message: 'Background tracking started' };
    } catch (error) {
        console.error('❌ Error starting background location tracking:', error);
        return { success: false, message: error.message };
    }
};

// Stop background location tracking
export const stopBackgroundLocationTracking = async () => {
    try {
        const isTaskDefined = await TaskManager.isTaskDefined(LOCATION_TASK_NAME);
        if (!isTaskDefined) {
            console.log('⚠️ Location task not defined, skipping stop');
            return { success: true };
        }

        const hasStarted = await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK_NAME);

        if (hasStarted) {
            await Location.stopLocationUpdatesAsync(LOCATION_TASK_NAME);
            // console.log('🛑 Background location tracking stopped');
        }

        return { success: true, message: 'Background tracking stopped' };
    } catch (error) {
        // Suppress errors as the goal is to stop tracking, and if it fails it's likely already stopped
        console.log('⚠️ Note: Error stopping background location tracking (ignoring):', error.message);
        return { success: true };
    }
};

// Define background fetch task for order alerts
TaskManager.defineTask(BACKGROUND_FETCH_TASK, async () => {
    try {
        // console.log('🔄 Background fetch task running...');

        // TODO: Check for new orders from server
        // const response = await api.get('/rider/check-orders');
        // if (response.data.hasNewOrders) {
        //   // Show notification
        // }

        return BackgroundFetch.BackgroundFetchResult.NewData;
    } catch (error) {
        console.error('❌ Background fetch error:', error);
        return BackgroundFetch.BackgroundFetchResult.Failed;
    }
});

// Register background fetch task
export const registerBackgroundFetchTask = async () => {
    try {
        await BackgroundFetch.registerTaskAsync(BACKGROUND_FETCH_TASK, {
            minimumInterval: 60, // Minimum interval in seconds (1 minute)
            stopOnTerminate: false,
            startOnBoot: true,
        });

        // console.log('✅ Background fetch task registered');
        return { success: true };
    } catch (error) {
        console.error('❌ Error registering background fetch:', error);
        return { success: false, message: error.message };
    }
};

// Unregister background fetch task
export const unregisterBackgroundFetchTask = async () => {
    try {
        const isTaskDefined = await TaskManager.isTaskDefined(BACKGROUND_FETCH_TASK);
        if (!isTaskDefined) {
            console.log('⚠️ Background fetch task not defined, skipping unregister');
            return { success: true };
        }

        await BackgroundFetch.unregisterTaskAsync(BACKGROUND_FETCH_TASK);
        console.log('🛑 Background fetch task unregistered');
        return { success: true };
    } catch (error) {
        // Silently ignore "Task not found" error as it means it's already unregistered
        // Also ignore generic "rejected" errors from ExpoBackgroundFetch which often mean the same thing
        if (error.message && (
            error.message.includes('Task not found') ||
            error.message.includes('ExpoBackgroundFetch.unregisterTaskAsync')
        )) {
            return { success: true };
        }

        // Suppress other errors as the goal is to unregister
        console.log('⚠️ Note: Error unregistering background fetch (ignoring):', error.message);
        return { success: true };
    }
};

export default {
    requestLocationPermissions,
    checkLocationPermissions,
    getCurrentLocation,
    startBackgroundLocationTracking,
    stopBackgroundLocationTracking,
    registerBackgroundFetchTask,
    unregisterBackgroundFetchTask,
};
