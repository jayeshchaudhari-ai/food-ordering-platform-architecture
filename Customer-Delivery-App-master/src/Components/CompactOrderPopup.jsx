import React, { useState, useEffect, useRef } from 'react';
import {
  Box,
  Typography,
  IconButton,
  Button,
  Snackbar,
  Paper,
  Slide
} from '@mui/material';
import {
  Close as CloseIcon,
  LocalShipping as LocalShippingIcon,
  Restaurant as RestaurantIcon,
  CheckCircle as CheckCircleIcon,
  Receipt as ReceiptIcon,
  Notifications as NotificationsIcon
} from '@mui/icons-material';
import { useSocket } from '../context/SocketContext';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import api from '../utils/axiosConfig';

function SlideTransition(props) {
  return <Slide {...props} direction="up" />;
}

const CompactOrderPopup = () => {
  const { orderUpdates, isConnected } = useSocket();
  const { userData } = useSelector((state) => state.user);
  const { cartItems } = useSelector((state) => state.cart);
  const navigate = useNavigate();

  const [currentOrder, setCurrentOrder] = useState(null);
  const [isVisible, setIsVisible] = useState(false);
  const [dismissedOrder, setDismissedOrder] = useState({ id: null, status: null });
  const [timeLeftStr, setTimeLeftStr] = useState('');

  const prevCartLength = useRef(cartItems?.length || 0);

  // Timer for estimated delivery
  useEffect(() => {
    if (!currentOrder?.estimatedDeliveryTime) {
      setTimeLeftStr('');
      return;
    }
    
    // Initial call
    const updateTimer = () => {
      const target = new Date(currentOrder.estimatedDeliveryTime).getTime();
      const now = new Date().getTime();
      const diff = target - now;

      if (diff <= 0) {
        setTimeLeftStr('Arriving soon');
      } else {
        const min = Math.floor(diff / 60000);
        const sec = Math.floor((diff % 60000) / 1000);
        setTimeLeftStr(`Arriving in ${min}m ${sec}s`);
      }
    };
    
    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [currentOrder?.estimatedDeliveryTime]);

  // Instantly hide popup if an item is added to the cart
  useEffect(() => {
    if (cartItems && cartItems.length > prevCartLength.current) {
      setIsVisible(false);
    }
    prevCartLength.current = cartItems?.length || 0;
  }, [cartItems]);

  // Check for active orders
  useEffect(() => {
    const checkActiveOrders = async () => {
      if (!userData?._id) return;

      try {
        const response = await api.get(`/orders?customerId=${userData._id}`);
        const orders = response.data || [];

        // Find active orders (not delivered or cancelled)
        const activeOrders = orders.filter(order =>
          !['delivered', 'cancelled'].includes(order.OrderStatus)
        );

        if (activeOrders.length > 0) {
          const targetOrder = activeOrders[0];
          
          const isDismissed = dismissedOrder.id === targetOrder._id && dismissedOrder.status === targetOrder.OrderStatus;

          if (!isDismissed) {
            if (!currentOrder || currentOrder._id !== targetOrder._id || currentOrder.OrderStatus !== targetOrder.OrderStatus) {
              setCurrentOrder(targetOrder);
              setIsVisible(true);
            }
          }
        } else {
          setIsVisible(false);
          setCurrentOrder(null);
        }
      } catch (error) {
        console.error("Error checking active orders:", error);
      }
    };

    checkActiveOrders();
    const interval = setInterval(checkActiveOrders, 10000); // Check every 10 seconds

    return () => clearInterval(interval);
  }, [userData?._id, isConnected, dismissedOrder, currentOrder]);

  // Handle real-time socket updates
  useEffect(() => {
    if (orderUpdates.length > 0 && currentOrder) {
      const latestUpdate = orderUpdates[orderUpdates.length - 1];
      if (latestUpdate.orderId === currentOrder._id && latestUpdate.status !== currentOrder.OrderStatus) {
        setCurrentOrder(prev => ({
          ...prev,
          OrderStatus: latestUpdate.status,
          estimatedDeliveryTime: latestUpdate.estimatedDeliveryTime || prev?.estimatedDeliveryTime
        }));
        setIsVisible(true);
      }
    }
  }, [orderUpdates, currentOrder]);

  const handleClose = () => {
    if (currentOrder) {
      setDismissedOrder({ id: currentOrder._id, status: currentOrder.OrderStatus });
    }
    setIsVisible(false);
  };

  const getStatusIcon = (status) => {
    switch (status?.toLowerCase()) {
      case 'placed': return <ReceiptIcon fontSize="small" />;
      case 'preparing': return <RestaurantIcon fontSize="small" />;
      case 'ready': return <CheckCircleIcon fontSize="small" />;
      case 'dispatch': return <LocalShippingIcon fontSize="small" />;
      case 'delivered': return <CheckCircleIcon fontSize="small" />;
      default: return <NotificationsIcon fontSize="small" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'placed': return '#ff9800';
      case 'preparing': return '#2196f3';
      case 'ready': return '#9c27b0';
      case 'dispatch': return '#4caf50';
      case 'delivered': return '#2e7d32';
      default: return '#1976d2';
    }
  };

  if (!currentOrder) return null;

  const orderStatus = currentOrder.OrderStatus || 'placed';
  const color = getStatusColor(orderStatus);

  return (
    <Snackbar
      open={isVisible}
      onClose={() => {}} // Only close explicitly on button click or cart add
      anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      TransitionComponent={SlideTransition}
      sx={{ 
        mb: { xs: 10, md: 4 }, // Clear the bottom nav bar on mobile
        zIndex: 9999
      }}
    >
      <Paper
        elevation={6}
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          p: 1.5,
          gap: 2,
          borderRadius: 8, // Pill shape
          bgcolor: 'rgba(255, 255, 255, 0.98)',
          backdropFilter: 'blur(10px)',
          border: `2px solid ${color}`,
          minWidth: { xs: '90vw', sm: 340 },
          boxShadow: `0 8px 24px ${color}40`,
        }}
      >
        {/* Status & Time */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, pl: 1 }}>
          <Box sx={{ color: color, display: 'flex' }}>
            {getStatusIcon(orderStatus)}
          </Box>
          <Box>
            <Typography variant="body2" sx={{ fontWeight: 800, color: '#1a1a1a', lineHeight: 1.2, textTransform: 'uppercase', letterSpacing: '0.5px', fontSize: '0.75rem' }}>
              {orderStatus}
            </Typography>
            {currentOrder.estimatedDeliveryTime && (
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, fontSize: '0.7rem' }}>
                {timeLeftStr || 'Calculating time...'}
              </Typography>
            )}
          </Box>
        </Box>

        {/* Actions */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <Button
            size="small"
            variant="contained"
            onClick={() => {
              setIsVisible(false);
              navigate('/Orders');
            }}
            sx={{
              bgcolor: color,
              color: 'white',
              borderRadius: 4,
              textTransform: 'none',
              fontWeight: 800,
              px: 2,
              py: 0.5,
              minWidth: 'auto',
              fontSize: '0.75rem',
              boxShadow: 'none',
              '&:hover': {
                bgcolor: color,
                boxShadow: `0 4px 12px ${color}60`
              }
            }}
          >
            Track
          </Button>
          <IconButton size="small" onClick={handleClose} sx={{ color: 'grey.500', p: 0.5 }}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </Box>
      </Paper>
    </Snackbar>
  );
};

export default CompactOrderPopup;