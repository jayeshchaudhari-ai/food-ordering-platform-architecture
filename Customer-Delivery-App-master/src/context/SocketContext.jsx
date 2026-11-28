import React, { createContext, useContext, useEffect, useState, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';
import { useSelector } from 'react-redux';
import { API_BASE_URL, SOCKET_URL } from '../config.js';

const SocketContext = createContext();

export const useSocket = () => {
  const context = useContext(SocketContext);

  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};

export const SocketProvider = ({ children }) => {
  // Initialize all state hooks at the top level
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [orderUpdates, setOrderUpdates] = useState([]);
  const [processedNotifications, setProcessedNotifications] = useState(new Set());
  const [connectionAttempts, setConnectionAttempts] = useState(0);
  const [lastConnectionTime, setLastConnectionTime] = useState(null);
  const [notificationPermission, setNotificationPermission] = useState('default');
  const [isNotificationSupported, setIsNotificationSupported] = useState(false);

  // Safely access Redux store - wrap in try-catch to handle initialization
  let userState = null;
  try {
    userState = useSelector((state) => state?.user);
  } catch (error) {
    console.warn('Redux store not available yet, using fallback values');
  }

  const userData = userState?.userData || null;
  const isLogin = userState?.isLogin || false;

  const audioRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);
  const socketRef = useRef(null); // Keep socket in ref to avoid dependency issues

  // Check notification support and permission on mount
  useEffect(() => {
    const checkNotificationSupport = () => {
      if ('Notification' in window) {
        setIsNotificationSupported(true);
        setNotificationPermission(Notification.permission);
        // console.log('🔔 Browser notifications are supported');
        // console.log('🔔 Current permission:', Notification.permission);
      } else {
        setIsNotificationSupported(false);
        // console.log('🔔 Browser notifications are not supported');
      }
    };

    checkNotificationSupport();
  }, []);

  // Request notification permission
  const requestNotificationPermission = async () => {
    if (!isNotificationSupported) {
      // console.log('🔔 Notifications not supported');
      return false;
    }

    if (Notification.permission === 'granted') {
      setNotificationPermission('granted');
      return true;
    }

    if (Notification.permission === 'denied') {
      setNotificationPermission('denied');
      // console.log('🔔 Notification permission denied');
      return false;
    }

    try {
      const permission = await Notification.requestPermission();
      setNotificationPermission(permission);

      if (permission === 'granted') {
        // console.log('🔔 Notification permission granted!');
        return true;
      } else {
        // console.log('🔔 Notification permission denied');
        return false;
      }
    } catch (error) {
      console.error('🔔 Error requesting notification permission:', error);
      return false;
    }
  };

  // Initialize audio element
  useEffect(() => {
    // Try to load the notification sound
    const audio = new Audio('/notification.mp3');

    // Check if the audio file is valid
    audio.addEventListener('error', (e) => {
      // console.log('🔊 Notification.mp3 failed to load, trying alternative...');
      // Try alternative audio file
      audioRef.current = new Audio('/videoplayback.m4a');
      audioRef.current.volume = 0.6;
      audioRef.current.preload = 'auto';
    });

    audio.addEventListener('canplaythrough', () => {
      // console.log('🔊 Notification sound loaded successfully');
      audioRef.current = audio;
      audioRef.current.volume = 0.6;
      audioRef.current.preload = 'auto';
    });

    // Load the audio
    audio.load();

    // Cleanup
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  // Function to play notification sound
  const playNotificationSound = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.currentTime = 0; // Reset to beginning
      audioRef.current.play().catch(error => {
        console.log('🔊 Audio play failed:', error);
        // Fallback: Create a simple beep using Web Audio API
        createBeepSound();
      });
    } else {
      // If no audio file is loaded, create a beep sound
      createBeepSound();
    }
  }, []);

  // Fallback function to create a beep sound using Web Audio API
  const createBeepSound = () => {
    try {
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);

      oscillator.frequency.setValueAtTime(800, audioContext.currentTime); // 800Hz tone
      oscillator.type = 'sine';

      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime); // 30% volume
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3); // Fade out

      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.3); // Stop after 300ms

      // console.log('🔊 Playing fallback beep sound');
    } catch (error) {
      console.log('🔊 Web Audio API fallback also failed:', error);
    }
  };

  // Enhanced function to show browser notification
  const showBrowserNotification = useCallback((title, message, options = {}) => {
    if (!isNotificationSupported) {
      // console.log('🔔 Notifications not supported');
      return;
    }

    if (Notification.permission !== 'granted') {
      // console.log('🔔 Notification permission not granted');
      return;
    }

    try {
      const defaultOptions = {
        body: message,
        icon: '/food-icon.svg',
        badge: '/food-icon.svg',
        requireInteraction: false,
        silent: false, // Allow sound for important notifications
        tag: `order-${Date.now()}`, // Prevent duplicate notifications
        data: {
          url: window.location.href, // URL to open when clicked
          timestamp: new Date().toISOString()
        },
        ...options
      };

      // Remove actions for direct browser notifications (not supported)
      delete defaultOptions.actions;

      const notification = new Notification(title, defaultOptions);

      // Handle notification click
      notification.onclick = (event) => {
        event.preventDefault();

        // Default click behavior - focus window and go to orders
        window.focus();
        if (window.location.pathname !== '/orders') {
          window.location.href = '/orders';
        }
      };

      // Handle notification close
      notification.onclose = () => {
        // console.log('🔔 Notification closed:', title);
      };

      // Auto-close notification after 10 seconds (except for important ones)
      if (!options.requireInteraction) {
        setTimeout(() => {
          notification.close();
        }, 10000);
      }

      // console.log('🔔 Browser notification shown:', title);
    } catch (error) {
      console.error('🔔 Error showing browser notification:', error);
    }
  }, [isNotificationSupported]);

  // Function to show notification with actions (for service worker)
  const showNotificationWithActions = useCallback((title, message, options = {}) => {
    // For now, just show a regular browser notification
    showBrowserNotification(title, message, options);
  }, [showBrowserNotification]);

  // Function to show order status notification
  const showOrderStatusNotification = useCallback((orderId, status, estimatedTime = null) => {
    const statusMessages = {
      'confirmed': 'Your order has been confirmed!',
      'preparing': 'Your order is being prepared!',
      'ready': 'Your order is ready for pickup!',
      'out_for_delivery': 'Your order is out for delivery!',
      'delivered': 'Your order has been delivered!',
      'cancelled': 'Your order has been cancelled.',
      'failed': 'Your order could not be processed.'
    };

    const message = statusMessages[status] || `Your order status has been updated to: ${status}`;
    const title = `Order #${orderId} Update`;

    // Play notification sound
    playNotificationSound();

    // Show browser notification
    showBrowserNotification(title, message, {
      requireInteraction: status === 'delivered' || status === 'cancelled',
      data: { orderId, status }
    });
  }, [playNotificationSound, showBrowserNotification]);

  // Enhanced reconnection logic
  const handleReconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
    }

    const maxAttempts = 5;
    const baseDelay = 1000; // 1 second

    if (connectionAttempts >= maxAttempts) {
      // console.log('🔌 Max reconnection attempts reached');
      return;
    }

    const delay = baseDelay * Math.pow(2, connectionAttempts); // Exponential backoff
    // console.log(`🔌 Attempting to reconnect in ${delay}ms (attempt ${connectionAttempts + 1}/${maxAttempts})`);

    reconnectTimeoutRef.current = setTimeout(() => {
      setConnectionAttempts(prev => prev + 1);
    }, delay);
  }, [connectionAttempts]);

  // Initialize socket connection - memoized with useCallback
  const initializeSocket = useCallback(() => {
    try {
      // Disconnect existing socket if any
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }

      // console.log('🔌 Initializing socket connection...');
      const newSocket = io(SOCKET_URL, {
        transports: ['websocket', 'polling'],
        timeout: 20000,
        forceNew: true
      });

      newSocket.on('connect', () => {
        // console.log('🔌 Socket connected successfully');
        setIsConnected(true);
        setConnectionAttempts(0);
        setLastConnectionTime(new Date().toISOString());

        // Emit user data if available
        if (userData && userData._id) {
          newSocket.emit('user_connected', {
            userId: userData._id,
            userType: 'customer'
          });
        }
      });

      newSocket.on('disconnect', (reason) => {
        // console.log('🔌 Socket disconnected:', reason);
        setIsConnected(false);

        if (reason === 'io server disconnect') {
          // Server disconnected us, try to reconnect
          handleReconnect();
        }
      });

      newSocket.on('connect_error', (error) => {
        console.error('🔌 Socket connection error:', error);
        setIsConnected(false);
        handleReconnect();
      });

      newSocket.on('order_update', (data) => {
        // console.log('📦 Order update received:', data);

        // Check if we've already processed this notification
        const notificationKey = `${data.orderId}-${data.status}-${data.timestamp}`;
        setProcessedNotifications(prev => {
          if (prev.has(notificationKey)) {
            // console.log('📦 Duplicate notification, skipping');
            return prev;
          }

          // Add to processed notifications
          const newSet = new Set(prev);
          newSet.add(notificationKey);

          // Add to order updates
          setOrderUpdates(prevUpdates => [...prevUpdates, data]);

          // Show notification
          showOrderStatusNotification(data.orderId, data.status, data.estimatedTime);

          // Play notification sound
          playNotificationSound();

          return newSet;
        });
      });

      newSocket.on('order_status_change', (data) => {
        // console.log('📦 Order status change received:', data);

        // Check if we've already processed this notification
        const notificationKey = `${data.orderId}-${data.status}-${Date.now()}`;
        setProcessedNotifications(prev => {
          if (prev.has(notificationKey)) {
            // console.log('📦 Duplicate notification, skipping');
            return prev;
          }

          // Add to processed notifications
          const newSet = new Set(prev);
          newSet.add(notificationKey);

          // Add to order updates
          setOrderUpdates(prevUpdates => [...prevUpdates, data]);

          // Show notification
          showOrderStatusNotification(data.orderId, data.status, data.estimatedTime);

          // Play notification sound
          playNotificationSound();

          return newSet;
        });
      });

      newSocket.on('delivery_update', (data) => {
        // console.log('🚚 Delivery update received:', data);

        // Check if we've already processed this notification
        const notificationKey = `delivery-${data.orderId}-${Date.now()}`;
        setProcessedNotifications(prev => {
          if (prev.has(notificationKey)) {
            // console.log('🚚 Duplicate notification, skipping');
            return prev;
          }

          // Add to processed notifications
          const newSet = new Set(prev);
          newSet.add(notificationKey);

          // Add to order updates
          setOrderUpdates(prevUpdates => [...prevUpdates, data]);

          // Show notification
          showBrowserNotification(
            `Delivery Update - Order #${data.orderId}`,
            `Your order is ${data.status}. ${data.message || ''}`,
            { requireInteraction: false }
          );

          // Play notification sound
          playNotificationSound();

          return newSet;
        });
      });

      socketRef.current = newSocket;
      setSocket(newSocket);
    } catch (error) {
      console.error('🔌 Error initializing socket:', error);
      handleReconnect();
    }
  }, [userData, handleReconnect, showOrderStatusNotification, showBrowserNotification, playNotificationSound]);

  // Initialize socket when user data is available
  useEffect(() => {
    if (userData && userData._id && isLogin) {
      // console.log('🔌 User logged in, initializing socket connection');
      initializeSocket();
    } else if (socketRef.current) {
      // console.log('🔌 User logged out, disconnecting socket');
      socketRef.current.disconnect();
      socketRef.current = null;
      setSocket(null);
      setIsConnected(false);
    }

    // Cleanup function
    return () => {
      if (socketRef.current) {
        // console.log('🔌 Cleaning up socket connection');
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = null;
      }
    };
  }, [userData, isLogin, initializeSocket]);

  // Function to clear order updates
  const clearOrderUpdates = useCallback(() => {
    setOrderUpdates([]);
    setProcessedNotifications(new Set());
  }, []);

  // Function to get connection status
  const getConnectionStatus = () => {
    return {
      isConnected,
      connectionAttempts,
      lastConnectionTime,
      userData: userData ? { id: userData._id, name: userData.CustomerName } : null
    };
  };

  // Function to test notification
  const testNotification = () => {
    showBrowserNotification(
      'Test Notification',
      'This is a test notification from the food delivery app!',
      { requireInteraction: false }
    );
    playNotificationSound();
  };

  const contextValue = {
    socket,
    isConnected,
    orderUpdates,
    notificationPermission,
    isNotificationSupported,
    requestNotificationPermission,
    showBrowserNotification,
    showOrderStatusNotification,
    playNotificationSound,
    clearOrderUpdates,
    getConnectionStatus,
    testNotification,
    userData,
    isLogin
  };

  return (
    <SocketContext.Provider value={contextValue}>
      {children}
    </SocketContext.Provider>
  );
}; 
