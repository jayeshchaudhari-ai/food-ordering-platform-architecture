import React, { useState, useEffect, useRef } from 'react';
import {
  Snackbar,
  Box,
  Typography,
  IconButton,
  Paper,
  Slide,
  Button
} from '@mui/material';
import {
  Close as CloseIcon,
  Notifications as NotificationsIcon,
  LocalShipping as LocalShippingIcon,
  Restaurant as RestaurantIcon,
  CheckCircle as CheckCircleIcon,
  Receipt as ReceiptIcon,
  WifiOff as WifiOffIcon
} from '@mui/icons-material';
import { useSocket } from '../context/SocketContext';
import { useLocation, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { keyframes } from '@mui/system';

// Custom slide transition
function SlideTransition(props) {
  return <Slide {...props} direction="up" />;
}

const pulseAnimation = keyframes`
  0% { transform: scale(1); opacity: 1; }
  50% { transform: scale(1.1); opacity: 0.7; }
  100% { transform: scale(1); opacity: 1; }
`;

const OrderNotification = () => {
  const { orderUpdates, connectionStatus, connectionAttempts } = useSocket();
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [currentUpdate, setCurrentUpdate] = useState(null);
  const [processedUpdates, setProcessedUpdates] = useState(new Set());
  
  // To track cart items and instantly hide popup
  const { cartItems } = useSelector(state => state.cart);
  const prevCartLength = useRef(cartItems?.length || 0);

  // Instantly hide popup if an item is added to the cart
  useEffect(() => {
    if (cartItems && cartItems.length > prevCartLength.current) {
      setOpen(false);
    }
    prevCartLength.current = cartItems?.length || 0;
  }, [cartItems]);

  const timeoutRef = useRef(null);
  const lastLocationRef = useRef(location.pathname);

  // Clear notification when navigating to different pages
  useEffect(() => {
    if (lastLocationRef.current !== location.pathname) {
      setOpen(false);
      lastLocationRef.current = location.pathname;
    }
  }, [location.pathname]);

  useEffect(() => {
    if (orderUpdates.length > 0) {
      const latestUpdate = orderUpdates[orderUpdates.length - 1];
      
      const updateKey = `${latestUpdate.orderId}-${latestUpdate.status}`;
      if (processedUpdates.has(updateKey)) return;

      setCurrentUpdate(latestUpdate);
      setProcessedUpdates(prev => new Set([...prev, updateKey]));
      
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      
      timeoutRef.current = setTimeout(() => {
        setOpen(true);
      }, 500);
    }
  }, [orderUpdates, processedUpdates]);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  const handleClose = (event, reason) => {
    if (reason === 'clickaway') return;
    setOpen(false);
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'placed': return <ReceiptIcon />;
      case 'preparing': return <RestaurantIcon />;
      case 'ready': return <CheckCircleIcon />;
      case 'dispatch': return <LocalShippingIcon />;
      case 'delivered': return <CheckCircleIcon />;
      default: return <NotificationsIcon />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'placed': return '#ff9800';
      case 'preparing': return '#2196f3';
      case 'ready': return '#9c27b0';
      case 'dispatch': return '#4caf50';
      case 'delivered': return '#2e7d32';
      default: return '#1976d2';
    }
  };

  if (!currentUpdate) return null;

  return (
    <>
      {/* Connection Status Indicator */}
      <Snackbar
        open={connectionStatus === 'reconnecting'}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
        sx={{ mt: 8 }}
      >
        <Paper elevation={3} sx={{ p: 1.5, borderRadius: 8, bgcolor: '#fff3cd', border: '1px solid #ffeaa7', display: 'flex', alignItems: 'center', gap: 1 }}>
          <WifiOffIcon sx={{ color: '#f39c12' }} />
          <Typography variant="body2" sx={{ color: '#856404', fontWeight: 600 }}>
            Reconnecting ({connectionAttempts})
          </Typography>
        </Paper>
      </Snackbar>

      {/* Compact Order Notification */}
      <Snackbar
        open={open}
        autoHideDuration={6000}
        onClose={handleClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        TransitionComponent={SlideTransition}
        disableWindowBlurListener={true}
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
            p: 1.2,
            pr: 1,
            gap: 2,
            borderRadius: 8, // Pill shape
            bgcolor: 'rgba(255, 255, 255, 0.95)',
            backdropFilter: 'blur(10px)',
            border: `2px solid ${getStatusColor(currentUpdate.status)}`,
            minWidth: { xs: '90vw', sm: 340 },
            boxShadow: `0 8px 24px ${getStatusColor(currentUpdate.status)}40`,
          }}
        >
          {/* Status & Time */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, pl: 1 }}>
            <Box sx={{ 
              color: getStatusColor(currentUpdate.status), 
              display: 'flex',
              animation: `${pulseAnimation} 2s infinite`
            }}>
              {getStatusIcon(currentUpdate.status)}
            </Box>
            <Box>
              <Typography variant="body2" sx={{ fontWeight: 800, color: '#1a1a1a', lineHeight: 1.2, textTransform: 'uppercase', letterSpacing: '0.5px', fontSize: '0.75rem' }}>
                {currentUpdate.status}
              </Typography>
              {currentUpdate.estimatedDeliveryTime && (
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, fontSize: '0.7rem' }}>
                  Arriving: {new Date(currentUpdate.estimatedDeliveryTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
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
                setOpen(false);
                navigate('/Orders');
              }}
              sx={{
                bgcolor: getStatusColor(currentUpdate.status),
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
                  bgcolor: getStatusColor(currentUpdate.status),
                  boxShadow: `0 4px 12px ${getStatusColor(currentUpdate.status)}60`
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
    </>
  );
};

export default OrderNotification;