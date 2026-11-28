import React, { createContext, useState, useEffect, useContext } from 'react';
import { Alert } from 'react-native';
import io from 'socket.io-client';
import { AuthContext } from './AuthContext';
import { API_URL } from '../services/api';
import api from '../services/api';
import { initializeAudio, playNotificationWithVibration, stopSound } from '../services/notificationSound';
import { initializePushNotifications } from '../services/pushNotificationService';

export const SocketContext = createContext();

// Remove '/api' from the end of API_URL to get base URL
const SOCKET_URL = API_URL.replace('/api', '');

export const SocketProvider = ({ children }) => {
    const [socket, setSocket] = useState(null);
    const { rider } = useContext(AuthContext);

    useEffect(() => {
        if (rider) {
            // Initialize Audio
            initializeAudio();

            // Initialize Push Notifications and register token
            const setupNotifications = async () => {
                const { success, token } = await initializePushNotifications();
                if (success && token) {
                    try {
                        await api.post('/rider/register-push-token', { pushToken: token });
                        console.log('✅ Push token registered with backend');
                    } catch (error) {
                        console.error('❌ Failed to register push token:', error);
                    }
                }
            };
            setupNotifications();

            const newSocket = io(SOCKET_URL, {
                transports: ['websocket'],
                reconnection: true,
                reconnectionAttempts: 10,
                reconnectionDelay: 1000
            });

            newSocket.on('connect', () => {
                console.log('Socket connected');
                const riderId = rider.id || rider._id;
                console.log('Joining with riderId:', riderId);
                newSocket.emit('join-rider', { riderId });
            });

            // Listen for new order notifications via socket (Foreground/Active)
            newSocket.on('new-order-notification', async (data) => {
                console.log('🔔 New Order Notification received via Socket:', data);

                // Play sound and vibrate
                await playNotificationWithVibration();

                // Show alert logic (Visible Modal)
                Alert.alert(
                    'New Order Available! 🍔',
                    `New order for $${data.orderDetails?.totalAmount || '0'} at ${data.orderDetails?.shortAddress || ''}`,
                    [
                        {
                            text: 'View',
                            onPress: () => {
                                // Navigation would ideally happen here
                            }
                        },
                        {
                            text: 'Dismiss',
                            style: 'cancel',
                            onPress: () => stopSound() // Stop sound on dismiss
                        }
                    ]
                );
            });

            setSocket(newSocket);

            return () => {
                newSocket.close();
                stopSound(); // Stop any playing sound on cleanup
            };
        } else {
            if (socket) {
                socket.close();
                setSocket(null);
            }
        }
    }, [rider]);

    return (
        <SocketContext.Provider value={{ socket }}>
            {children}
        </SocketContext.Provider>
    );
};
