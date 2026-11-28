import React, { useState, useEffect, useContext, useRef } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, Switch, Alert, RefreshControl, ScrollView } from 'react-native';
import { AuthContext } from '../context/AuthContext';
import { SocketContext } from '../context/SocketContext';
import api from '../services/api';
import NewOrderPopup from '../components/NewOrderPopup';
import { Ionicons } from '@expo/vector-icons';
import * as LocationService from '../services/locationService';
import * as NotificationSound from '../services/notificationSound';
import * as PushNotificationService from '../services/pushNotificationService';

import { useFocusEffect } from '@react-navigation/native';

const HomeScreen = ({ navigation }) => {
    const { rider, logout, updateRider, refreshProfile } = useContext(AuthContext);
    const { socket } = useContext(SocketContext);

    const [availableOrders, setAvailableOrders] = useState([]);
    const [activeOrders, setActiveOrders] = useState([]);
    // Treat 'busy' as online for UI purposes (switch should be ON)
    const [isOnline, setIsOnline] = useState(rider?.riderStatus === 'online' || rider?.riderStatus === 'busy');
    const [refreshing, setRefreshing] = useState(false);

    // Popup State
    const [popupVisible, setPopupVisible] = useState(false);
    const [popupOrder, setPopupOrder] = useState(null);

    // Push notification token
    const [pushToken, setPushToken] = useState(null);
    const notificationListener = useRef();
    const responseListener = useRef();

    // Initialize audio and push notifications on mount
    useEffect(() => {
        NotificationSound.initializeAudio();
        initializePushNotifications();

        // Cleanup listeners on unmount
        return () => {
            if (notificationListener.current) {
                notificationListener.current.remove();
            }
            if (responseListener.current) {
                responseListener.current.remove();
            }
        };
    }, []);

    // Initialize push notifications
    const initializePushNotifications = async () => {
        try {
            const result = await PushNotificationService.initializePushNotifications();

            if (result.success && result.token) {
                // console.log('✅ Push notifications initialized');
                setPushToken(result.token);

                // Set up notification listeners
                setupNotificationListeners();
            } else {
                // console.log('⚠️ Push notifications not available:', result.message);
            }
        } catch (error) {
            console.error('Error initializing push notifications:', error);
        }
    };

    // Set up notification listeners
    const setupNotificationListeners = () => {
        // Listen for notifications received while app is in foreground
        notificationListener.current = PushNotificationService.addNotificationReceivedListener(notification => {
            // console.log('🔔 Notification received in foreground:', notification);

            const data = notification.request.content.data;
            if (data && data.orderId) {
                // Show popup for new order
                handlePushNotification(data);
            }
        });

        // Listen for notification taps (when user taps notification)
        responseListener.current = PushNotificationService.addNotificationResponseListener(response => {
            // console.log('👆 Notification tapped:', response);

            const data = response.notification.request.content.data;
            if (data && data.orderId) {
                // Navigate to order details
                navigation.navigate('OrderDetails', { orderId: data.orderId });
            }
        });
    };

    // Handle push notification data
    const handlePushNotification = (data) => {
        const notification = {
            orderId: data.orderId,
            customerName: data.customerName,
            customerPhone: data.customerPhone,
            deliveryAddress: data.deliveryAddress,
            totalAmount: data.totalAmount,
            orderItems: data.orderItems,
            paymentMethod: data.paymentMethod,
            specialInstructions: data.specialInstructions,
            status: data.status,
            restaurantName: data.restaurantName || 'New Regal Palace',
            shortAddress: data.shortAddress || 'Delivery Address',
            estimatedPayout: data.estimatedPayout || data.totalAmount,
            timestamp: data.timestamp || new Date()
        };

        // Play notification sound and vibrate
        NotificationSound.playNotificationWithVibration();

        // Show popup
        setPopupOrder(notification);
        setPopupVisible(true);

        // Add to available orders
        setAvailableOrders(prev => {
            const exists = prev.some(order => order.orderId === data.orderId);
            if (exists) return prev;
            return [notification, ...prev];
        });
    };

    // Refresh profile and orders when screen comes into focus
    useFocusEffect(
        React.useCallback(() => {
            const syncStatus = async () => {
                if (refreshProfile) {
                    const updatedRider = await refreshProfile();
                    if (updatedRider) {
                        // Update local isOnline state based on fresh data
                        setIsOnline(updatedRider.riderStatus === 'online' || updatedRider.riderStatus === 'busy');

                        // If online/busy, fetch orders
                        if (updatedRider.riderStatus === 'online' || updatedRider.riderStatus === 'busy') {
                            fetchAllOrders();
                        }
                    }
                }
            };

            syncStatus();
        }, [])
    );

    // Sync local state with rider context
    useEffect(() => {
        if (rider) {
            setIsOnline(rider.riderStatus === 'online' || rider.riderStatus === 'busy');
        }
    }, [rider]);

    // Effect to handle manual toggle or initial load (if not handled by focus effect)
    useEffect(() => {
        if (isOnline) {
            fetchAllOrders();
        }
    }, [isOnline]);

    // Socket listeners for new orders
    useEffect(() => {
        if (socket) {
            // console.log('🔌 Setting up socket listeners...');

            // Listen for new order notifications (existing)
            socket.on('new-order-notification', (notification) => {
                // console.log('📦 New order notification received:', notification);

                // Play notification sound and vibrate
                NotificationSound.playNotificationWithVibration();

                setPopupOrder(notification);
                setPopupVisible(true);

                setAvailableOrders(prev => {
                    const exists = prev.some(order =>
                        (order.notificationId && order.notificationId === notification.notificationId) ||
                        (order.orderId && order.orderId === notification.orderId)
                    );
                    if (exists) return prev;
                    return [notification, ...prev];
                });
            });

            // Listen for new order available (when restaurant marks as ready)
            socket.on('new-order-available', (orderData) => {
                // console.log('🚴 New order available for pickup:', orderData);

                // Play notification sound and vibrate
                NotificationSound.playNotificationWithVibration();

                const notification = {
                    orderId: orderData.orderId,
                    customerName: orderData.customerName,
                    customerPhone: orderData.customerPhone,
                    deliveryAddress: orderData.deliveryAddress,
                    totalAmount: orderData.totalAmount,
                    orderItems: orderData.orderItems,
                    paymentMethod: orderData.paymentMethod,
                    specialInstructions: orderData.specialInstructions,
                    status: orderData.status,
                    restaurantName: 'New Regal Palace',
                    shortAddress: orderData.deliveryAddress?.fullAddress || 'Delivery Address',
                    estimatedPayout: orderData.totalAmount,
                    timestamp: orderData.timestamp
                };

                setPopupOrder(notification);
                setPopupVisible(true);

                setAvailableOrders(prev => {
                    const exists = prev.some(order => order.orderId === orderData.orderId);
                    if (exists) return prev;
                    return [notification, ...prev];
                });
            });

            socket.on('order-taken', ({ orderId }) => {
                setAvailableOrders(prev => prev.filter(order => order.orderId !== orderId));

                if (popupOrder && popupOrder.orderId === orderId) {
                    // Stop notification sound
                    NotificationSound.stopSound();

                    // Close popup
                    setPopupVisible(false);
                    setPopupOrder(null);

                    Alert.alert('Order Taken', 'This order has been accepted by another rider.');
                }
            });

            // Listen for account blocked event
            socket.on('account-blocked', ({ message }) => {
                // console.log('🚫 Account blocked event received');
                Alert.alert(
                    'Account Blocked',
                    message || 'Your account has been blocked. Please contact support.',
                    [
                        {
                            text: 'OK',
                            onPress: () => {
                                logout(); // This will clear token and navigate to login
                            }
                        }
                    ],
                    { cancelable: false }
                );
            });

            // Listen for join errors (when trying to connect while blocked)
            socket.on('join-error', ({ message }) => {
                console.log('❌ Join error received:', message);
                Alert.alert(
                    'Connection Error',
                    message,
                    [
                        {
                            text: 'OK',
                            onPress: () => {
                                logout();
                            }
                        }
                    ],
                    { cancelable: false }
                );
            });
        }

        return () => {
            if (socket) {
                socket.off('new-order-notification');
                socket.off('new-order-available');
                socket.off('order-taken');
                socket.off('account-blocked');
                socket.off('join-error');
            }
        };
    }, [socket, popupOrder]);

    const fetchAllOrders = async () => {
        setRefreshing(true);
        await Promise.all([fetchAvailableOrders(), fetchActiveOrders()]);
        setRefreshing(false);
    };

    const fetchAvailableOrders = async () => {
        try {
            const response = await api.get('/rider/orders/available');
            if (response.data.success) {
                setAvailableOrders(response.data.orders);
            }
        } catch (error) {
            console.log('Error fetching available orders:', error);
        }
    };

    const fetchActiveOrders = async () => {
        try {
            const response = await api.get('/rider/orders/active');
            if (response.data.success) {
                setActiveOrders(response.data.orders);
            }
        } catch (error) {
            console.log('Error fetching active orders:', error);
        }
    };

    const toggleStatus = async (value) => {
        try {
            // If going online, request location permissions first
            if (value) {
                const permissionResult = await LocationService.requestLocationPermissions();

                if (!permissionResult.success) {
                    Alert.alert(
                        'Location Required',
                        'Location access is required to receive order alerts and track deliveries. Please enable location permissions in your device settings.',
                        [{ text: 'OK' }]
                    );
                    return; // Don't go online without permissions
                }

                // Start background location tracking
                const trackingResult = await LocationService.startBackgroundLocationTracking();
                if (!trackingResult.success) {
                    // console.log('⚠️ Failed to start background tracking:', trackingResult.message);
                }

                // Register background fetch for order alerts
                const fetchResult = await LocationService.registerBackgroundFetchTask();
                if (!fetchResult.success) {
                    // console.log('⚠️ Failed to register background fetch:', fetchResult.message);
                }
            } else {
                // Stop background tracking when going offline
                await LocationService.stopBackgroundLocationTracking();
                await LocationService.unregisterBackgroundFetchTask();
            }

            const status = value ? 'online' : 'offline';
            const response = await api.put('/rider/status', {
                isAvailable: value,
                riderStatus: status
            });

            if (response.data.success) {
                setIsOnline(value);
                // Update global rider context
                if (rider && updateRider) {
                    updateRider({
                        isAvailable: value,
                        riderStatus: status
                    });
                }

                if (value) {
                    // Register push notification token with backend
                    if (pushToken) {
                        try {
                            await api.post('/rider/register-push-token', {
                                pushToken: pushToken
                            });
                            // console.log('✅ Push token registered with backend');
                        } catch (error) {
                            console.error('Error registering push token:', error);
                        }
                    }

                    fetchAllOrders();
                    Alert.alert(
                        'You\'re Online!',
                        'You will now receive new order notifications even when the app is in the background.'
                    );
                } else {
                    Alert.alert('You\'re Offline', 'You won\'t receive new orders until you go online.');
                }
            }
        } catch (error) {
            Alert.alert('Error', 'Failed to update status');
            // Revert switch if failed
            setIsOnline(!value);
        }
    };

    const handleAcceptPopup = async () => {
        if (!popupOrder) return;

        try {
            // Stop notification sound
            NotificationSound.stopSound();

            const response = await api.post('/rider/orders/accept', {
                orderId: popupOrder.orderId,
                notificationId: popupOrder.notificationId
            });

            if (response.data.success) {
                setPopupVisible(false);
                setPopupOrder(null);
                Alert.alert('Success', 'Order Accepted!');
                fetchAllOrders();
                navigation.navigate('OrderDetails', { orderId: popupOrder.orderId });
            }
        } catch (error) {
            setPopupVisible(false);
            Alert.alert('Error', error.response?.data?.message || 'Failed to accept order');
        }
    };

    const handleDeclinePopup = async () => {
        if (!popupOrder) return;

        const declinedOrderId = popupOrder.orderId;

        try {
            // Stop notification sound
            NotificationSound.stopSound();

            await api.post('/rider/orders/decline', {
                orderId: popupOrder.orderId,
                notificationId: popupOrder.notificationId
            });

            // Close popup first
            setPopupVisible(false);
            setPopupOrder(null);

            // Remove from available orders
            const updatedOrders = availableOrders.filter(o => o.orderId !== declinedOrderId);
            setAvailableOrders(updatedOrders);

            // Check if there are more orders
            if (updatedOrders.length > 0) {
                // Show next order after a short delay
                setTimeout(() => {
                    const nextOrder = updatedOrders[0];
                    setPopupOrder(nextOrder);
                    setPopupVisible(true);
                    NotificationSound.playNotificationWithVibration();
                }, 500); // 500ms delay for smooth transition
            }
        } catch (error) {
            console.log('Error declining:', error);
            setPopupVisible(false);
        }
    };

    const getStatusBadge = (status) => {
        const statusMap = {
            'preparing': { text: 'Preparing', color: '#17a2b8', icon: 'restaurant-outline' },
            'ready': { text: 'Ready', color: '#28a745', icon: 'checkmark-circle-outline' },
            'dispatch': { text: 'On Delivery', color: '#007AFF', icon: 'bicycle-outline' },
            'delivered': { text: 'Delivered', color: '#28a745', icon: 'checkmark-done-outline' }
        };
        return statusMap[status] || { text: status, color: '#666', icon: 'help-circle-outline' };
    };

    const renderOrderItem = ({ item, isActive }) => {
        const statusBadge = isActive ? getStatusBadge(item.OrderStatus) : null;

        return (
            <TouchableOpacity
                style={[styles.orderCard, isActive && styles.activeCard]}
                onPress={() => navigation.navigate('OrderDetails', {
                    orderId: item.orderId || item._id,
                    notificationId: item.notificationId
                })}
                activeOpacity={0.7}
            >
                <View style={styles.orderHeader}>
                    <View style={styles.restaurantInfo}>
                        <Ionicons name="restaurant" size={20} color="#ff9800" />
                        <Text style={styles.restaurantName}>{item.restaurantName || 'New Regal Palace'}</Text>
                    </View>
                    {isActive && statusBadge && (
                        <View style={[styles.statusBadge, { backgroundColor: statusBadge.color }]}>
                            <Ionicons name={statusBadge.icon} size={14} color="white" />
                            <Text style={styles.statusText}>{statusBadge.text}</Text>
                        </View>
                    )}
                    {!isActive && (
                        <View style={styles.newBadge}>
                            <Ionicons name="notifications" size={14} color="#155724" />
                            <Text style={styles.newBadgeText}>NEW</Text>
                        </View>
                    )}
                </View>

                <View style={styles.orderDetails}>
                    <View style={styles.addressRow}>
                        <Ionicons name="location-outline" size={18} color="#dc3545" />
                        <Text style={styles.address} numberOfLines={2}>
                            {item.shortAddress || item.deliveryAddress?.fullAddress || 'Delivery Address'}
                        </Text>
                    </View>

                    <View style={styles.orderFooter}>
                        <View style={styles.priceContainer}>
                            <Ionicons name="cash-outline" size={18} color="#28a745" />
                            <Text style={styles.price}>₹{item.estimatedPayout || item.totalAmount}</Text>
                        </View>
                        <View style={styles.arrowContainer}>
                            <Ionicons name="chevron-forward" size={20} color="#007AFF" />
                        </View>
                    </View>
                </View>
            </TouchableOpacity>
        );
    };

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <View style={styles.headerLeft}>
                    <Ionicons name="bicycle" size={28} color="#007AFF" />
                    <View>
                        <Text style={styles.headerTitle}>New Regal Palace   </Text>
                        <Text style={styles.headerSubtitle}>Welcome, {rider?.name}!</Text>
                    </View>
                </View>
                <View style={styles.headerRight}>
                    <TouchableOpacity
                        onPress={() => navigation.navigate('ProfileTab')}
                        style={styles.profileButton}
                    >
                        <Ionicons name="person-circle-outline" size={32} color="#007AFF" />
                    </TouchableOpacity>
                </View>
            </View>

            {/* Status Toggle */}
            <View style={styles.statusContainer}>
                <View style={styles.statusLeft}>
                    <View style={[styles.statusDot, { backgroundColor: isOnline ? '#28a745' : '#dc3545' }]} />
                    <Text style={styles.statusText}>
                        Status: <Text style={[styles.statusValue, { color: isOnline ? '#28a745' : '#dc3545' }]}>
                            {isOnline ? 'Online' : 'Offline'}
                        </Text>
                    </Text>
                </View>
                <Switch
                    value={isOnline}
                    onValueChange={toggleStatus}
                    trackColor={{ false: "#dc3545", true: "#28a745" }}
                    thumbColor={isOnline ? "#fff" : "#fff"}
                    ios_backgroundColor="#dc3545"
                />
            </View>

            {/* Orders List */}
            {isOnline ? (
                <ScrollView
                    contentContainerStyle={styles.scrollContent}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={fetchAllOrders} />
                    }
                >
                    {/* Active Orders Section */}
                    {activeOrders.length > 0 && (
                        <View style={styles.section}>
                            <View style={styles.sectionHeader}>
                                <Ionicons name="bicycle-outline" size={24} color="#007AFF" />
                                <Text style={styles.sectionTitle}>My Active Orders</Text>
                                <View style={styles.badge}>
                                    <Text style={styles.badgeText}>{activeOrders.length}</Text>
                                </View>
                            </View>
                            {activeOrders.map(item => (
                                <View key={item._id}>
                                    {renderOrderItem({ item, isActive: true })}
                                </View>
                            ))}
                        </View>
                    )}

                    {/* Available Orders Section */}
                    <View style={styles.section}>
                        <View style={styles.sectionHeader}>
                            <Ionicons name="notifications-outline" size={24} color="#28a745" />
                            <Text style={styles.sectionTitle}>Available Orders</Text>
                            <View style={styles.badge}>
                                <Text style={styles.badgeText}>{availableOrders.length}</Text>
                            </View>
                        </View>
                        {availableOrders.length === 0 ? (
                            <View style={styles.emptyState}>
                                <Ionicons name="checkmark-circle-outline" size={64} color="#ccc" />
                                <Text style={styles.emptyText}>No new orders available</Text>
                                <Text style={styles.emptySubtext}>Pull down to refresh</Text>
                            </View>
                        ) : (
                            availableOrders.map(item => (
                                <View key={item.notificationId || item.orderId}>
                                    {renderOrderItem({ item, isActive: false })}
                                </View>
                            ))
                        )}
                    </View>
                </ScrollView>
            ) : (
                <View style={styles.offlineContainer}>
                    <Ionicons name="moon-outline" size={80} color="#ccc" />
                    <Text style={styles.offlineTitle}>You're Offline</Text>
                    <Text style={styles.offlineText}>Toggle the switch above to start receiving orders</Text>
                </View>
            )}

            {/* New Order Popup */}
            <NewOrderPopup
                visible={popupVisible}
                order={popupOrder}
                onAccept={handleAcceptPopup}
                onDecline={handleDeclinePopup}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f8f9fa',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 20,
        paddingTop: 50,
        backgroundColor: 'white',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    headerLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#333',
    },
    headerSubtitle: {
        fontSize: 14,
        color: '#666',
        marginTop: 2,
    },
    headerRight: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    profileButton: {
        padding: 4,
    },
    logoutButton: {
        padding: 8,
    },
    statusContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 16,
        margin: 15,
        marginBottom: 10,
        backgroundColor: 'white',
        borderRadius: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    statusLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    statusDot: {
        width: 12,
        height: 12,
        borderRadius: 6,
    },
    statusText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#333',
    },
    statusValue: {
        fontWeight: 'bold',
    },
    scrollContent: {
        padding: 15,
        paddingTop: 5,
    },
    section: {
        marginBottom: 25,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
        gap: 8,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#333',
        flex: 1,
    },
    badge: {
        backgroundColor: '#007AFF',
        borderRadius: 12,
        paddingHorizontal: 10,
        paddingVertical: 4,
    },
    badgeText: {
        color: 'white',
        fontSize: 14,
        fontWeight: 'bold',
    },
    orderCard: {
        backgroundColor: 'white',
        borderRadius: 12,
        marginBottom: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
        borderLeftWidth: 4,
        borderLeftColor: '#28a745',
        overflow: 'hidden',
    },
    activeCard: {
        borderLeftColor: '#007AFF',
        backgroundColor: '#f0f8ff',
    },
    orderHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 15,
        paddingBottom: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0',
    },
    restaurantInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        flex: 1,
    },
    restaurantName: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#333',
    },
    statusBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
        gap: 4,
    },
    newBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#d4edda',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
        gap: 4,
    },
    newBadgeText: {
        color: '#155724',
        fontSize: 12,
        fontWeight: 'bold',
    },
    orderDetails: {
        padding: 15,
    },
    addressRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 8,
        marginBottom: 12,
    },
    address: {
        fontSize: 14,
        color: '#666',
        flex: 1,
        lineHeight: 20,
    },
    orderFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    priceContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    price: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#28a745',
    },
    arrowContainer: {
        backgroundColor: '#e3f2fd',
        borderRadius: 20,
        padding: 6,
    },
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        padding: 40,
        backgroundColor: 'white',
        borderRadius: 12,
    },
    emptyText: {
        fontSize: 16,
        color: '#666',
        marginTop: 15,
        fontWeight: '600',
    },
    emptySubtext: {
        fontSize: 14,
        color: '#999',
        marginTop: 5,
    },
    offlineContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 40,
    },
    offlineTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#333',
        marginTop: 20,
    },
    offlineText: {
        fontSize: 16,
        color: '#666',
        marginTop: 10,
        textAlign: 'center',
    },
});

export default HomeScreen;
