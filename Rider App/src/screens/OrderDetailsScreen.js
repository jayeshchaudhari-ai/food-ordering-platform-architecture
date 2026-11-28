import React, { useState, useEffect, useContext } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert, ActivityIndicator, RefreshControl, Linking } from 'react-native';
import { AuthContext } from '../context/AuthContext';
import api from '../services/api';
import { Ionicons } from '@expo/vector-icons';

const OrderDetailsScreen = ({ route, navigation }) => {
    const { orderId, notificationId } = route.params;
    const { rider } = useContext(AuthContext);
    const [order, setOrder] = useState(null);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);
    const [refreshing, setRefreshing] = useState(false);

    useEffect(() => {
        fetchOrderDetails();
    }, []);

    const fetchOrderDetails = async () => {
        try {
            const response = await api.get(`/rider/orders/${orderId}`);
            // console.log('Fetch Order Response:', JSON.stringify(response.data, null, 2));
            if (response.data.success) {
                setOrder(response.data.order);
            }
        } catch (error) {
            console.log('Error fetching order details:', error);
            Alert.alert('Error', 'Could not fetch order details');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    const onRefresh = () => {
        setRefreshing(true);
        fetchOrderDetails();
    };

    const handleAccept = async () => {
        try {
            setActionLoading(true);
            const response = await api.post('/rider/orders/accept', {
                orderId,
                notificationId
            });

            if (response.data.success) {
                setOrder(prev => ({
                    ...prev,
                    assignedRider: {
                        _id: rider.id || rider._id,
                        name: rider.name,
                        phone: rider.phone
                    }
                }));
                Alert.alert('Success', 'Order accepted successfully!');
                fetchOrderDetails();
            }
        } catch (error) {
            Alert.alert('Error', error.response?.data?.message || 'Failed to accept order');
        } finally {
            setActionLoading(false);
        }
    };

    const handleDecline = async () => {
        Alert.alert(
            'Decline Order',
            'Are you sure you want to decline this order?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Decline',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            setActionLoading(true);
                            await api.post('/rider/orders/decline', {
                                orderId,
                                notificationId
                            });
                            navigation.goBack();
                        } catch (error) {
                            Alert.alert('Error', 'Failed to decline order');
                        } finally {
                            setActionLoading(false);
                        }
                    }
                }
            ]
        );
    };

    const handlePickup = async () => {
        Alert.alert(
            'Confirm Pickup',
            'Have you picked up the order from the restaurant?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Confirm Pickup',
                    onPress: async () => {
                        try {
                            setActionLoading(true);
                            const response = await api.put(`/rider/orders/${orderId}/status`, {
                                newStatus: 'dispatch',
                                orderId
                            });

                            if (response.data.success) {
                                Alert.alert('Success', 'Order marked as picked up!');
                                fetchOrderDetails();
                            }
                        } catch (error) {
                            Alert.alert('Error', 'Failed to update status');
                        } finally {
                            setActionLoading(false);
                        }
                    }
                }
            ]
        );
    };

    const handleDeliver = async () => {
        Alert.alert(
            'Confirm Delivery',
            'Have you delivered the order to the customer?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Confirm Delivery',
                    onPress: async () => {
                        try {
                            setActionLoading(true);
                            const response = await api.put(`/rider/orders/${orderId}/status`, {
                                newStatus: 'delivered',
                                orderId
                            });

                            if (response.data.success) {
                                Alert.alert(
                                    'Success',
                                    'Order delivered successfully! 🎉',
                                    [{ text: 'OK', onPress: () => navigation.navigate('Main') }]
                                );
                            }
                        } catch (error) {
                            Alert.alert('Error', 'Failed to update status');
                        } finally {
                            setActionLoading(false);
                        }
                    }
                }
            ]
        );
    };

    const makePhoneCall = (phoneNumber) => {
        if (phoneNumber) {
            Linking.openURL(`tel:${phoneNumber}`);
        } else {
            Alert.alert('Error', 'Phone number not available');
        }
    };

    const openMaps = (address) => {
        if (address) {
            const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
            Linking.openURL(url);
        }
    };

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#007AFF" />
                <Text style={styles.loadingText}>Loading order details...</Text>
            </View>
        );
    }

    if (!order) {
        return (
            <View style={styles.errorContainer}>
                <Ionicons name="alert-circle-outline" size={64} color="#dc3545" />
                <Text style={styles.errorText}>Order not found</Text>
                <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
                    <Text style={styles.backButtonText}>Go Back</Text>
                </TouchableOpacity>
            </View>
        );
    }

    const isAssignedToMe = order.assignedRider && (
        (typeof order.assignedRider === 'object' && order.assignedRider._id?.toString() === rider._id?.toString()) ||
        (typeof order.assignedRider === 'object' && order.assignedRider._id?.toString() === rider.id?.toString()) ||
        order.assignedRider?.toString() === rider._id?.toString() ||
        order.assignedRider?.toString() === rider.id?.toString()
    );

    const getStatusInfo = () => {
        const statusMap = {
            'placed': { color: '#ffc107', icon: 'time-outline', text: 'Order Placed' },
            'preparing': { color: '#17a2b8', icon: 'restaurant-outline', text: 'Preparing' },
            'ready': { color: '#28a745', icon: 'checkmark-circle-outline', text: 'Ready for Pickup' },
            'dispatch': { color: '#007AFF', icon: 'bicycle-outline', text: 'Out for Delivery' },
            'delivered': { color: '#28a745', icon: 'checkmark-done-circle-outline', text: 'Delivered' }
        };
        return statusMap[order.status] || { color: '#666', icon: 'help-circle-outline', text: order.status };
    };

    const statusInfo = getStatusInfo();

    return (
        <ScrollView
            style={styles.container}
            refreshControl={
                <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
            }
        >
            {/* Status Header */}
            <View style={[styles.statusHeader, { backgroundColor: statusInfo.color }]}>
                <Ionicons name={statusInfo.icon} size={32} color="white" />
                <Text style={styles.statusHeaderText}>{statusInfo.text}</Text>
            </View>

            {/* Order ID Card */}
            <View style={styles.card}>
                <View style={styles.cardHeader}>
                    <Ionicons name="receipt-outline" size={24} color="#007AFF" />
                    <Text style={styles.cardTitle}>Order Details</Text>
                </View>
                <View style={styles.infoRow}>
                    <Text style={styles.label}>Order ID:</Text>
                    <Text style={styles.value}>#{order.orderId?.slice(-8).toUpperCase()}</Text>
                </View>
                <View style={styles.infoRow}>
                    <Text style={styles.label}>Date:</Text>
                    <Text style={styles.value}>{new Date(order.createdAt).toLocaleString()}</Text>
                </View>
                <View style={styles.infoRow}>
                    <Text style={styles.label}>Payment:</Text>
                    <View style={{ flex: 1, alignItems: 'flex-end' }}>
                        <Text style={[
                            styles.value,
                            { color: (order.paymentMethod?.toLowerCase().includes('cash') || order.paymentMethod?.toLowerCase().includes('cod')) ? '#dc3545' : '#28a745', fontWeight: 'bold' }
                        ]}>
                            {(order.paymentMethod?.toLowerCase().includes('cash') || order.paymentMethod?.toLowerCase().includes('cod')) ? 'COD (Cash on Delivery)' : 'Paid Online'}
                        </Text>
                        {(order.paymentMethod?.toLowerCase().includes('cash') || order.paymentMethod?.toLowerCase().includes('cod')) && (
                            <Text style={{ color: '#dc3545', fontSize: 13, fontWeight: 'bold', marginTop: 2 }}>
                                ⚠️ Collect Cash: ₹{order.totalAmount || order.total || 0}
                            </Text>
                        )}
                    </View>
                </View>
            </View>

            {/* Customer Details Card */}
            <View style={styles.card}>
                <View style={styles.cardHeader}>
                    <Ionicons name="person-outline" size={24} color="#28a745" />
                    <Text style={styles.cardTitle}>Customer Details</Text>
                </View>
                <View style={styles.infoRow}>
                    <Text style={styles.label}>Name:</Text>
                    <Text style={styles.value}>
                        {order.customerId?.CustomerName || order.customerName || 'N/A'}
                    </Text>
                </View>
                {(order.status !== 'delivered' && order.status !== 'cancelled') && (
                    <View style={styles.infoRow}>
                        <Text style={styles.label}>Phone:</Text>
                        <TouchableOpacity onPress={() => makePhoneCall(order.customerId?.CustomerMob || order.customerPhone)}>
                            <Text style={[styles.value, styles.linkText]}>
                                {order.customerId?.CustomerMob || order.customerPhone || 'N/A'}
                            </Text>
                        </TouchableOpacity>
                    </View>
                )}

                {/* Delivery Address */}
                {(order.status !== 'delivered' && order.status !== 'cancelled') && (
                    <View style={styles.addressContainer}>
                        <View style={styles.addressHeader}>
                            <Ionicons name="location-outline" size={20} color="#dc3545" />
                            <Text style={styles.addressLabel}>Delivery Address</Text>
                        </View>
                        <Text style={styles.addressText}>
                            {order.deliveryAddress?.fullAddress || order.deliveryAddress?.address || 'N/A'}
                        </Text>
                        <TouchableOpacity
                            style={styles.mapButton}
                            onPress={() => openMaps(order.deliveryAddress?.fullAddress || order.deliveryAddress?.address)}
                        >
                            <Ionicons name="navigate-outline" size={18} color="white" />
                            <Text style={styles.mapButtonText}>Open in Maps</Text>
                        </TouchableOpacity>
                    </View>
                )}
            </View>

            {/* Order Items Card */}
            <View style={styles.card}>
                <View style={styles.cardHeader}>
                    <Ionicons name="fast-food-outline" size={24} color="#ff9800" />
                    <Text style={styles.cardTitle}>Order Items</Text>
                </View>
                {(order.orderItems || order.items || []).map((item, index) => (
                    <View key={index} style={styles.itemRow}>
                        <View style={styles.itemLeft}>
                            <Text style={styles.itemQuantity}>{item.quantity}x</Text>
                            <Text style={styles.itemName}>
                                {item.dishId?.DishName || item.name || 'Item'}
                            </Text>
                        </View>
                        <Text style={styles.itemPrice}>₹{item.price || item.totalPrice || 0}</Text>
                    </View>
                ))}
                <View style={styles.divider} />
                <View style={styles.totalRow}>
                    <Text style={styles.totalLabel}>Total Amount</Text>
                    <Text style={styles.totalAmount}>₹{order.totalAmount || order.total || 0}</Text>
                </View>
            </View>

            {/* Action Buttons */}
            <View style={styles.actionContainer}>
                {/* Pickup Button - Shows when order is ready */}
                {order.status === 'ready' && (
                    <TouchableOpacity
                        style={[styles.actionButton, styles.pickupButton]}
                        onPress={handlePickup}
                        disabled={actionLoading}
                    >
                        <Ionicons name="bag-check-outline" size={24} color="white" />
                        <Text style={styles.buttonText}>Pickup Order</Text>
                    </TouchableOpacity>
                )}

                {/* Deliver Button - Shows when order is dispatched/picked up */}
                {(order.status === 'dispatch' || order.status === 'picked_up' || order.status === 'on_the_way') && (
                    <TouchableOpacity
                        style={[styles.actionButton, styles.deliverButton]}
                        onPress={handleDeliver}
                        disabled={actionLoading}
                    >
                        <Ionicons name="checkmark-done-circle-outline" size={24} color="white" />
                        <Text style={styles.buttonText}>Mark as Delivered</Text>
                    </TouchableOpacity>
                )}

                {/* Waiting State - Order is being prepared */}
                {order.status === 'preparing' && (
                    <View style={styles.waitingCard}>
                        <Ionicons name="time-outline" size={32} color="#17a2b8" />
                        <Text style={styles.waitingText}>Restaurant is preparing your order...</Text>
                        <Text style={styles.waitingSubtext}>You'll be able to pickup once it's ready</Text>
                    </View>
                )}

                {/* Completed State - Order delivered */}
                {order.status === 'delivered' && (
                    <View style={styles.completedCard}>
                        <Ionicons name="checkmark-done-circle" size={48} color="#28a745" />
                        <Text style={styles.completedText}>Order Delivered Successfully! 🎉</Text>
                    </View>
                )}

                {actionLoading && (
                    <ActivityIndicator size="small" color="#007AFF" style={styles.loader} />
                )}
            </View>
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f8f9fa',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#f8f9fa',
    },
    loadingText: {
        marginTop: 10,
        fontSize: 16,
        color: '#666',
    },
    errorContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#f8f9fa',
        padding: 20,
    },
    errorText: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#dc3545',
        marginTop: 15,
        marginBottom: 20,
    },
    backButton: {
        backgroundColor: '#007AFF',
        paddingHorizontal: 30,
        paddingVertical: 12,
        borderRadius: 25,
    },
    backButtonText: {
        color: 'white',
        fontSize: 16,
        fontWeight: 'bold',
    },
    statusHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        gap: 10,
    },
    statusHeaderText: {
        color: 'white',
        fontSize: 20,
        fontWeight: 'bold',
    },
    card: {
        backgroundColor: 'white',
        margin: 15,
        marginBottom: 0,
        borderRadius: 15,
        padding: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 15,
        paddingBottom: 10,
        borderBottomWidth: 2,
        borderBottomColor: '#f0f0f0',
        gap: 10,
    },
    cardTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#333',
    },
    infoRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 10,
        alignItems: 'center',
    },
    label: {
        fontSize: 15,
        color: '#666',
        fontWeight: '500',
    },
    value: {
        fontSize: 15,
        color: '#333',
        fontWeight: '600',
        flex: 1,
        textAlign: 'right',
    },
    linkText: {
        color: '#007AFF',
        textDecorationLine: 'underline',
    },
    addressContainer: {
        marginTop: 15,
        padding: 15,
        backgroundColor: '#fff3cd',
        borderRadius: 10,
        borderLeftWidth: 4,
        borderLeftColor: '#dc3545',
    },
    addressHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
        gap: 5,
    },
    addressLabel: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#856404',
    },
    addressText: {
        fontSize: 15,
        color: '#333',
        lineHeight: 22,
        marginBottom: 10,
    },
    mapButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#dc3545',
        padding: 10,
        borderRadius: 8,
        gap: 8,
    },
    mapButtonText: {
        color: 'white',
        fontSize: 14,
        fontWeight: 'bold',
    },
    itemRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 8,
    },
    itemLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
        gap: 10,
    },
    itemQuantity: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#007AFF',
        minWidth: 30,
    },
    itemName: {
        fontSize: 16,
        color: '#333',
        flex: 1,
    },
    itemPrice: {
        fontSize: 16,
        fontWeight: '600',
        color: '#28a745',
    },
    divider: {
        height: 2,
        backgroundColor: '#f0f0f0',
        marginVertical: 15,
    },
    totalRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    totalLabel: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#333',
    },
    totalAmount: {
        fontSize: 22,
        fontWeight: 'bold',
        color: '#28a745',
    },
    actionContainer: {
        padding: 15,
        paddingBottom: 30,
    },
    buttonRow: {
        flexDirection: 'row',
        gap: 10,
    },
    actionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        borderRadius: 12,
        gap: 8,
        flex: 1,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 4,
    },
    acceptButton: {
        backgroundColor: '#28a745',
    },
    declineButton: {
        backgroundColor: '#dc3545',
    },
    pickupButton: {
        backgroundColor: '#007AFF',
    },
    deliverButton: {
        backgroundColor: '#28a745',
    },
    buttonText: {
        color: 'white',
        fontSize: 16,
        fontWeight: 'bold',
    },
    waitingCard: {
        backgroundColor: '#d1ecf1',
        padding: 25,
        borderRadius: 12,
        alignItems: 'center',
        borderWidth: 2,
        borderColor: '#17a2b8',
    },
    waitingText: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#0c5460',
        marginTop: 10,
        textAlign: 'center',
    },
    waitingSubtext: {
        fontSize: 14,
        color: '#0c5460',
        marginTop: 5,
        textAlign: 'center',
    },
    completedCard: {
        backgroundColor: '#d4edda',
        padding: 30,
        borderRadius: 12,
        alignItems: 'center',
        borderWidth: 2,
        borderColor: '#28a745',
    },
    completedText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#155724',
        marginTop: 15,
        textAlign: 'center',
    },
    loader: {
        marginTop: 15,
    },
});

export default OrderDetailsScreen;
