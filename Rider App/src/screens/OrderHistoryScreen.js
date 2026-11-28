import React, { useState, useEffect, useContext } from 'react';
import { View, Text, FlatList, StyleSheet, ActivityIndicator, RefreshControl, TouchableOpacity, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import api from '../services/api';
import { AuthContext } from '../context/AuthContext';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

const OrderHistoryScreen = ({ navigation }) => {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const { rider } = useContext(AuthContext);

    const fetchOrderHistory = async () => {
        try {
            const response = await api.get('/rider/history');
            if (response.data.success) {
                setOrders(response.data.orders);
            }
        } catch (error) {
            console.log('Error fetching history:', error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        fetchOrderHistory();
    }, []);

    const onRefresh = () => {
        setRefreshing(true);
        fetchOrderHistory();
    };

    const calculateTotalEarnings = () => {
        return orders
            .filter(o => o.OrderStatus === 'delivered')
            .reduce((acc, curr) => acc + (curr.charges?.deliveryCharge || 0), 0);
    };

    const renderHeader = () => (
        <View style={styles.statsContainer}>
            <LinearGradient
                colors={['#007AFF', '#0056b3']}
                style={styles.statsCard}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
            >
                <View style={styles.statItem}>
                    <Text style={styles.statLabel}>Total Earnings</Text>
                    <Text style={styles.statValue}>₹{calculateTotalEarnings().toFixed(2)}</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statItem}>
                    <Text style={styles.statLabel}>Completed</Text>
                    <Text style={styles.statValue}>{orders.filter(o => o.OrderStatus === 'delivered').length}</Text>
                </View>
            </LinearGradient>
        </View>
    );

    const renderOrderItem = ({ item }) => {
        const isDelivered = item.OrderStatus === 'delivered';
        const date = new Date(item.createdAt || item.OrderDate);

        return (
            <TouchableOpacity
                style={styles.card}
                onPress={() => navigation.navigate('OrderDetails', { orderId: item._id })}
                activeOpacity={0.9}
            >
                <View style={styles.cardHeader}>
                    <View style={styles.restaurantRow}>
                        <View style={styles.iconContainer}>
                            <Ionicons name="restaurant" size={16} color="#007AFF" />
                        </View>
                        <Text style={styles.restaurantName} numberOfLines={1}>
                            {item.restaurantName || 'New Regal Palace'}
                        </Text>
                    </View>
                    <Text style={styles.amount}>₹{item.totalAmount}</Text>
                </View>

                <View style={styles.divider} />

                <View style={styles.cardBody}>
                    <View style={styles.infoRow}>
                        <Ionicons name="calendar-outline" size={14} color="#666" />
                        <Text style={styles.infoText}>
                            {date.toLocaleDateString()} • {date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </Text>
                    </View>

                    {(item.OrderStatus !== 'delivered' && item.OrderStatus !== 'cancelled') && (
                        <View style={styles.infoRow}>
                            <Ionicons name="location-outline" size={14} color="#666" />
                            <Text style={styles.infoText} numberOfLines={1}>
                                {item.deliveryAddress?.fullAddress || item.deliveryAddress?.address || 'Delivery Address'}
                            </Text>
                        </View>
                    )}

                    <View style={styles.infoRow}>
                        <Ionicons name="person-outline" size={14} color="#666" />
                        <Text style={styles.infoText}>
                            {item.customerId?.CustomerName || 'Guest Customer'}
                        </Text>
                    </View>
                </View>

                <View style={styles.cardFooter}>
                    <View style={[
                        styles.statusBadge,
                        { backgroundColor: isDelivered ? '#e8f5e9' : '#ffebee' }
                    ]}>
                        <Ionicons
                            name={isDelivered ? "checkmark-circle" : "close-circle"}
                            size={14}
                            color={isDelivered ? "#28a745" : "#dc3545"}
                        />
                        <Text style={[
                            styles.statusText,
                            { color: isDelivered ? "#28a745" : "#dc3545" }
                        ]}>
                            {item.OrderStatus.toUpperCase()}
                        </Text>
                    </View>
                    <Text style={styles.orderId}>#{item._id.slice(-6).toUpperCase()}</Text>
                </View>
            </TouchableOpacity >
        );
    };

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>History</Text>
                <Text style={styles.headerSubtitle}>Your past deliveries</Text>
            </View>

            {loading ? (
                <View style={styles.centerContainer}>
                    <ActivityIndicator size="large" color="#007AFF" />
                </View>
            ) : (
                <FlatList
                    data={orders}
                    renderItem={renderOrderItem}
                    keyExtractor={item => item._id}
                    contentContainerStyle={styles.list}
                    ListHeaderComponent={orders.length > 0 ? renderHeader : null}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
                    ListEmptyComponent={
                        <View style={styles.emptyState}>
                            <View style={styles.emptyIconContainer}>
                                <Ionicons name="time-outline" size={48} color="#ccc" />
                            </View>
                            <Text style={styles.emptyText}>No History Yet</Text>
                            <Text style={styles.emptySubtext}>Completed orders will show up here</Text>
                        </View>
                    }
                />
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f8f9fa',
    },
    header: {
        padding: 20,
        paddingTop: 60,
        backgroundColor: 'white',
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0',
    },
    headerTitle: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#1a1a1a',
    },
    headerSubtitle: {
        fontSize: 14,
        color: '#666',
        marginTop: 4,
    },
    centerContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    list: {
        padding: 15,
        paddingBottom: 30,
    },
    statsContainer: {
        marginBottom: 20,
    },
    statsCard: {
        flexDirection: 'row',
        padding: 20,
        borderRadius: 16,
        shadowColor: '#007AFF',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 8,
    },
    statItem: {
        flex: 1,
        alignItems: 'center',
    },
    statDivider: {
        width: 1,
        backgroundColor: 'rgba(255,255,255,0.3)',
        marginHorizontal: 15,
    },
    statLabel: {
        color: 'rgba(255,255,255,0.8)',
        fontSize: 12,
        marginBottom: 4,
        fontWeight: '600',
    },
    statValue: {
        color: 'white',
        fontSize: 24,
        fontWeight: 'bold',
    },
    card: {
        backgroundColor: 'white',
        borderRadius: 16,
        marginBottom: 15,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
        borderWidth: 1,
        borderColor: '#f0f0f0',
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 15,
    },
    restaurantRow: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
        marginRight: 10,
    },
    iconContainer: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: '#e3f2fd',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 10,
    },
    restaurantName: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#333',
        flex: 1,
    },
    amount: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#28a745',
    },
    divider: {
        height: 1,
        backgroundColor: '#f5f5f5',
    },
    cardBody: {
        padding: 15,
        gap: 8,
    },
    infoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    infoText: {
        fontSize: 13,
        color: '#666',
        flex: 1,
    },
    cardFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 15,
        paddingTop: 0,
    },
    statusBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 20,
        gap: 4,
    },
    statusText: {
        fontSize: 12,
        fontWeight: 'bold',
    },
    orderId: {
        fontSize: 12,
        color: '#999',
        fontFamily: 'monospace',
    },
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: 60,
    },
    emptyIconContainer: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: '#f5f5f5',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 15,
    },
    emptyText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#333',
    },
    emptySubtext: {
        fontSize: 14,
        color: '#999',
        marginTop: 5,
    },
});

export default OrderHistoryScreen;
