import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { Snackbar, Alert } from '@mui/material';
import { API_BASE_URL } from '../config';

const NotificationContext = createContext();

export const useNotification = () => useContext(NotificationContext);

export const NotificationProvider = ({ children }) => {
  const [notification, setNotification] = useState(null);
  const audioRef = useRef(null); // Remove audio for now to avoid path issues
  const [lastOrderIds, setLastOrderIds] = useState([]);

  const showNotification = (message, severity = 'info') => {
    setNotification({ message, severity });
    // Temporarily disable audio to avoid path issues
    // audioRef.current?.play().catch(() => {});
  };

  const checkNewOrders = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/orders`);
      const orders = await response.json();
      
      // Filter for today's placed orders
      const today = new Date();
      const placedOrders = orders.filter(order => {
        const orderDate = new Date(order.orderDate || order.OrderDate || order.createdAt);
        return orderDate.toDateString() === today.toDateString() && 
               order.OrderStatus?.toLowerCase() === 'placed';
      });

      const currentOrderIds = placedOrders.map(order => order._id);
      
      // Check for new orders
      const newOrderIds = currentOrderIds.filter(id => !lastOrderIds.includes(id));
      
      if (newOrderIds.length > 0) {
        showNotification(`New order received! Total placed orders: ${currentOrderIds.length}`, 'success');
      }
      
      setLastOrderIds(currentOrderIds);
    } catch (error) {
      console.error('Error checking orders:', error);
    }
  };

  useEffect(() => {
    // Request notification permission
    if (window.Notification && Notification.permission !== 'granted') {
      Notification.requestPermission();
    }

    // Set up polling for new orders
    const interval = setInterval(checkNewOrders, 5000);
    return () => clearInterval(interval);
  }, [lastOrderIds]);

  return (
    <NotificationContext.Provider value={{ showNotification }}>
      {children}
      <Snackbar
        open={!!notification}
        autoHideDuration={6000}
        onClose={() => setNotification(null)}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Alert 
          onClose={() => setNotification(null)} 
          severity={notification?.severity || 'info'}
          variant="filled"
        >
          {notification?.message}
        </Alert>
      </Snackbar>
    </NotificationContext.Provider>
  );
}; 