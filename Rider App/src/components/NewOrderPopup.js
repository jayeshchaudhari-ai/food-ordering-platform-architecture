import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, Modal, Animated, Vibration } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Audio } from 'expo-av';

const { width, height } = Dimensions.get('window');

const NewOrderPopup = ({ visible, order, onAccept, onDecline }) => {
    const translateY = useRef(new Animated.Value(height)).current;
    const scaleAnim = useRef(new Animated.Value(0)).current;
    const [timeLeft, setTimeLeft] = useState(120); // 2 minutes in seconds
    const [sound, setSound] = useState();

    useEffect(() => {
        if (visible) {
            // Reset timer
            setTimeLeft(120);

            // Play notification sound and vibrate
            playNotificationSound();
            Vibration.vibrate([0, 500, 200, 500]); // Vibration pattern

            // Animate popup entrance
            Animated.parallel([
                Animated.spring(translateY, {
                    toValue: 0,
                    useNativeDriver: true,
                    tension: 50,
                    friction: 8,
                }),
                Animated.spring(scaleAnim, {
                    toValue: 1,
                    useNativeDriver: true,
                    tension: 50,
                    friction: 7,
                })
            ]).start();
        } else {
            // Stop sound when popup closes
            if (sound) {
                sound.stopAsync().catch(() => { });
            }

            Animated.parallel([
                Animated.timing(translateY, {
                    toValue: height,
                    duration: 300,
                    useNativeDriver: true,
                }),
                Animated.timing(scaleAnim, {
                    toValue: 0,
                    duration: 200,
                    useNativeDriver: true,
                })
            ]).start();
        }
    }, [visible]);

    // Cleanup sound on unmount
    useEffect(() => {
        return sound
            ? () => {
                sound.unloadAsync().catch(() => { });
            }
            : undefined;
    }, [sound]);

    const playNotificationSound = async () => {
        try {
            // Set audio mode
            await Audio.setAudioModeAsync({
                playsInSilentModeIOS: true,
                staysActiveInBackground: false,
            });

            // Try to load and play sound
            // Note: Sound file is optional - app works fine without it
            try {
                const { sound: newSound } = await Audio.Sound.createAsync(
                    require('../assets/notification.mp3'),
                    { shouldPlay: true, isLooping: false, volume: 1.0 }
                );
                setSound(newSound);
            } catch (soundError) {
                // Sound file not found - that's okay, vibration still works
                console.log('Notification sound file not found. Using vibration only.');
            }
        } catch (error) {
            // Audio system error - not critical
            console.log('Audio system unavailable:', error.message);
        }
    };

    // Countdown timer
    useEffect(() => {
        if (!visible) return;

        const timer = setInterval(() => {
            setTimeLeft(prev => {
                if (prev <= 1) {
                    clearInterval(timer);
                    onDecline(); // Auto-decline when time runs out
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        return () => clearInterval(timer);
    }, [visible]);

    const formatTime = (seconds) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    const getTimerColor = () => {
        if (timeLeft > 60) return '#28a745'; // Green
        if (timeLeft > 30) return '#ffc107'; // Yellow
        return '#dc3545'; // Red
    };

    if (!visible && !order) return null;

    return (
        <Modal transparent visible={visible} animationType="fade">
            <View style={styles.overlay}>
                <Animated.View style={[styles.popup, { transform: [{ translateY }] }]}>
                    {/* Pulsing Header */}
                    <View style={styles.header}>
                        <Animated.View style={[styles.iconContainer, { transform: [{ scale: scaleAnim }] }]}>
                            <Ionicons name="notifications" size={32} color="#fff" />
                        </Animated.View>
                    </View>

                    <View style={styles.content}>
                        {/* Title */}
                        <Text style={styles.title}>🎉 New Order Available!</Text>

                        {/* Timer Badge */}
                        <View style={[styles.timerBadge, { backgroundColor: getTimerColor() }]}>
                            <Ionicons name="time-outline" size={20} color="white" />
                            <Text style={styles.timerText}>{formatTime(timeLeft)}</Text>
                        </View>

                        {/* Restaurant Info */}
                        <View style={styles.infoCard}>
                            <View style={styles.infoRow}>
                                <Ionicons name="restaurant" size={20} color="#ff9800" />
                                <View style={styles.infoTextContainer}>
                                    <Text style={styles.infoLabel}>Restaurant</Text>
                                    <Text style={styles.infoValue}>{order?.restaurantName || 'New Regal Palace'}</Text>
                                </View>
                            </View>

                            <View style={[styles.statDivider, { marginVertical: 10, width: '100%', height: 1, backgroundColor: '#eee' }]} />

                            {/* Payment Info */}
                            <View style={styles.infoRow}>
                                <Ionicons
                                    name={(order?.paymentMethod?.toLowerCase().includes('cash') || order?.paymentMethod === 'COD') ? "cash" : "card"}
                                    size={20}
                                    color={(order?.paymentMethod?.toLowerCase().includes('cash') || order?.paymentMethod === 'COD') ? "#dc3545" : "#28a745"}
                                />
                                <View style={styles.infoTextContainer}>
                                    <Text style={styles.infoLabel}>Payment Method</Text>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                        <Text style={[
                                            styles.infoValue,
                                            { color: (order?.paymentMethod?.toLowerCase().includes('cash') || order?.paymentMethod === 'COD') ? '#dc3545' : '#28a745' }
                                        ]}>
                                            {(order?.paymentMethod?.toLowerCase().includes('cash') || order?.paymentMethod === 'COD') ? 'COD (Cash on Delivery)' : 'Paid Online'}
                                        </Text>
                                        {(order?.paymentMethod?.toLowerCase().includes('cash') || order?.paymentMethod === 'COD') && (
                                            <View style={{
                                                backgroundColor: '#ffebee',
                                                paddingHorizontal: 8,
                                                paddingVertical: 2,
                                                borderRadius: 4,
                                                borderWidth: 1,
                                                borderColor: '#ffcdd2'
                                            }}>
                                                <Text style={{ color: '#c62828', fontWeight: 'bold', fontSize: 12 }}>
                                                    Collect ₹{order?.totalAmount || order?.total || 0}
                                                </Text>
                                            </View>
                                        )}
                                    </View>
                                </View>
                            </View>
                        </View>

                        {/* Location Info */}
                        <View style={styles.locationCard}>
                            <View style={styles.locationRow}>
                                <View style={styles.locationDot}>
                                    <Ionicons name="location" size={16} color="#28a745" />
                                </View>
                                <View style={styles.locationInfo}>
                                    <Text style={styles.locationLabel}>Pickup</Text>
                                    <Text style={styles.locationText}>{order?.restaurantName || 'Restaurant'}</Text>
                                    <Text style={styles.distanceText}>{order?.pickupDistance?.toFixed(1) || '0.0'} km away</Text>
                                </View>
                            </View>

                            <View style={styles.routeLine} />

                            <View style={styles.locationRow}>
                                <View style={[styles.locationDot, { backgroundColor: '#dc3545' }]}>
                                    <Ionicons name="location" size={16} color="white" />
                                </View>
                                <View style={styles.locationInfo}>
                                    <Text style={styles.locationLabel}>Drop-off</Text>
                                    <Text style={styles.locationText} numberOfLines={2}>
                                        {order?.shortAddress || order?.deliveryAddress?.fullAddress || 'Customer Location'}
                                    </Text>
                                    <Text style={styles.distanceText}>{order?.deliveryDistance?.toFixed(1) || '0.0'} km</Text>
                                </View>
                            </View>
                        </View>

                        {/* Stats
                        <View style={styles.statsContainer}>
                            <View style={styles.statBox}>
                                <Ionicons name="cash-outline" size={28} color="#28a745" />
                                <Text style={styles.statLabel}>Earnings</Text>
                                <Text style={styles.statValueAmount}>{order?.estimatedPayout || '$?'}</Text>
                            </View>

                            <View style={styles.statDivider} />

                            <View style={styles.statBox}>
                                <Ionicons name="navigate-outline" size={28} color="#007AFF" />
                                <Text style={styles.statLabel}>Distance</Text>
                                <Text style={styles.statValue}>
                                    {((order?.pickupDistance || 0) + (order?.deliveryDistance || 0)).toFixed(1)} km
                                </Text>
                            </View>

                            <View style={styles.statDivider} />

                            <View style={styles.statBox}>
                                <Ionicons name="time-outline" size={28} color="#ff9800" />
                                <Text style={styles.statLabel}>Est. Time</Text>
                                <Text style={styles.statValue}>
                                    {Math.ceil(((order?.pickupDistance || 0) + (order?.deliveryDistance || 0)) * 3)} min
                                </Text>
                            </View>
                        </View> */}

                        {/* Action Buttons */}
                        <View style={styles.actions}>
                            <TouchableOpacity
                                style={styles.declineButton}
                                onPress={onDecline}
                                activeOpacity={0.7}
                            >
                                <Ionicons name="close-circle" size={24} color="#dc3545" />
                                <Text style={styles.declineText}>Decline</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={styles.acceptButton}
                                onPress={onAccept}
                                activeOpacity={0.7}
                            >
                                <Ionicons name="checkmark-circle" size={24} color="white" />
                                <Text style={styles.acceptText}>Accept Order</Text>
                            </TouchableOpacity>
                        </View>

                        {/* Warning Text */}
                        <Text style={styles.warningText}>
                            ⚠️ Order will auto-decline in {formatTime(timeLeft)}
                        </Text>
                    </View>
                </Animated.View >
            </View >
        </Modal >
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.7)',
        justifyContent: 'flex-end',
    },
    popup: {
        backgroundColor: 'white',
        borderTopLeftRadius: 30,
        borderTopRightRadius: 30,
        paddingBottom: 20,
        minHeight: height * 0.75,
        elevation: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
    },
    header: {
        alignItems: 'center',
        paddingTop: 20,
        paddingBottom: 10,
    },
    iconContainer: {
        width: 70,
        height: 70,
        borderRadius: 35,
        backgroundColor: '#007AFF',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#007AFF',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.4,
        shadowRadius: 8,
        elevation: 8,
    },
    content: {
        paddingHorizontal: 20,
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#333',
        textAlign: 'center',
        marginTop: 15,
        marginBottom: 15,
    },
    timerBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'center',
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 25,
        gap: 8,
        marginBottom: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 4,
    },
    timerText: {
        color: 'white',
        fontWeight: 'bold',
        fontSize: 18,
    },
    infoCard: {
        backgroundColor: '#f8f9fa',
        borderRadius: 15,
        padding: 15,
        marginBottom: 15,
    },
    infoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    infoTextContainer: {
        flex: 1,
    },
    infoLabel: {
        fontSize: 12,
        color: '#666',
        marginBottom: 2,
    },
    infoValue: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#333',
    },
    locationCard: {
        backgroundColor: '#fff',
        borderRadius: 15,
        padding: 15,
        marginBottom: 15,
        borderWidth: 1,
        borderColor: '#e0e0e0',
    },
    locationRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 12,
    },
    locationDot: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#28a745',
        justifyContent: 'center',
        alignItems: 'center',
    },
    locationInfo: {
        flex: 1,
    },
    locationLabel: {
        fontSize: 12,
        color: '#666',
        marginBottom: 4,
        fontWeight: '600',
    },
    locationText: {
        fontSize: 15,
        color: '#333',
        fontWeight: '600',
        marginBottom: 4,
    },
    distanceText: {
        fontSize: 13,
        color: '#007AFF',
        fontWeight: '500',
    },
    routeLine: {
        width: 2,
        height: 30,
        backgroundColor: '#e0e0e0',
        marginLeft: 17,
        marginVertical: 8,
    },
    statsContainer: {
        flexDirection: 'row',
        backgroundColor: '#f8f9fa',
        borderRadius: 15,
        padding: 20,
        marginBottom: 20,
        justifyContent: 'space-around',
    },
    statBox: {
        alignItems: 'center',
        flex: 1,
    },
    statDivider: {
        width: 1,
        backgroundColor: '#dee2e6',
    },
    statLabel: {
        fontSize: 12,
        color: '#666',
        marginTop: 8,
        marginBottom: 4,
    },
    statValue: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#333',
    },
    actions: {
        flexDirection: 'row',
        gap: 12,
        marginBottom: 15,
    },
    declineButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        borderRadius: 15,
        backgroundColor: '#fff',
        borderWidth: 2,
        borderColor: '#dc3545',
        gap: 8,
    },
    acceptButton: {
        flex: 1.5,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        borderRadius: 15,
        backgroundColor: '#28a745',
        gap: 8,
        shadowColor: '#28a745',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 6,
        elevation: 6,
    },
    declineText: {
        color: '#dc3545',
        fontSize: 16,
        fontWeight: 'bold',
    },
    acceptText: {
        color: 'white',
        fontSize: 16,
        fontWeight: 'bold',
    },
    warningText: {
        textAlign: 'center',
        fontSize: 13,
        color: '#666',
        fontStyle: 'italic',
    },
});

export default NewOrderPopup;
