import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Chip,
  LinearProgress,
  Alert,
  IconButton,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Grid,
  useTheme,
  useMediaQuery,
  Avatar,
  Stack,
  Tooltip,
  Divider
} from '@mui/material';
import {
  CheckCircle as CheckCircleIcon,
  LocalShipping as LocalShippingIcon,
  Restaurant as RestaurantIcon,
  Receipt as ReceiptIcon,
  AccessTime as AccessTimeIcon,
  Phone as PhoneIcon,
  Person as PersonIcon,
  DirectionsCar as DirectionsCarIcon,
  ArrowForwardIos as ArrowForwardIosIcon,
  LocationOn as LocationOnIcon,
  Timer as TimerIcon,
  Home as HomeIcon
} from '@mui/icons-material';
import { useSocket } from '../context/SocketContext';
import { keyframes } from '@mui/system';

// Pulsing animation for active status indicators
const pulsingAnimation = keyframes`
  0% { transform: scale(1); opacity: 1; box-shadow: 0 0 0 0 rgba(33, 150, 243, 0.4); }
  50% { transform: scale(1.05); opacity: 0.8; box-shadow: 0 0 0 6px rgba(33, 150, 243, 0); }
  100% { transform: scale(1); opacity: 1; box-shadow: 0 0 0 0 rgba(33, 150, 243, 0); }
`;

// Subtle shimmer for background
const shimmer = keyframes`
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
`;

const OrderTracking = ({ order, onStatusUpdate }) => {
  const { orderUpdates, isConnected } = useSocket();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  const [timeRemaining, setTimeRemaining] = useState(null);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [lastStatus, setLastStatus] = useState(order.OrderStatus);
  const [hasRecentUpdate, setHasRecentUpdate] = useState(false);

  // Order status configuration
  const steps = [
    { label: 'Placed', status: 'placed', icon: <ReceiptIcon fontSize="small" /> },
    { label: 'Cooking', status: 'preparing', icon: <RestaurantIcon fontSize="small" /> },
    { label: 'Ready', status: 'ready', icon: <CheckCircleIcon fontSize="small" /> },
    { label: 'On Way', status: 'dispatch', icon: <LocalShippingIcon fontSize="small" /> },
    { label: 'Delivered', status: 'delivered', icon: <HomeIcon fontSize="small" /> } // Placeholder for HomeIcon if needed, actually using CheckCircle usually
  ];

  // Helper used in steps, define HomeIcon simply as CheckCircle or similar if not imported
  // But let's stick to standard imports active.

  // Calculate time remaining
  useEffect(() => {
    if (order.estimatedDeliveryTime) {
      const updateTimeRemaining = () => {
        const now = new Date();
        const estimatedTime = new Date(order.estimatedDeliveryTime);
        const diff = estimatedTime - now;

        if (diff > 0) {
          const minutes = Math.floor(diff / 60000);
          const seconds = Math.floor((diff % 60000) / 1000);
          setTimeRemaining({ minutes, seconds });
        } else {
          setTimeRemaining({ minutes: 0, seconds: 0 });
        }
      };
      updateTimeRemaining();
      const interval = setInterval(updateTimeRemaining, 1000);
      return () => clearInterval(interval);
    }
  }, [order.estimatedDeliveryTime]);

  // Socket updates
  useEffect(() => {
    const relevantUpdate = orderUpdates.find(update => update.orderId === order._id);
    if (relevantUpdate && onStatusUpdate) {
      onStatusUpdate(relevantUpdate);
      if (relevantUpdate.status !== lastStatus) {
        setHasRecentUpdate(true);
        setLastStatus(relevantUpdate.status);
        setTimeout(() => setHasRecentUpdate(false), 5000);
      }
    }
  }, [orderUpdates, order._id, onStatusUpdate, lastStatus]);

  const getStatusColor = (status) => {
    const s = status?.toLowerCase();
    if (s === 'placed') return theme.palette.info.main;
    if (s === 'preparing') return '#ff9800'; // Orange
    if (s === 'ready') return '#9c27b0'; // Purple
    if (s === 'dispatch' || s === 'on the way') return '#2196f3'; // Blue
    if (s === 'delivered') return '#4caf50'; // Green
    if (s === 'cancelled') return '#f44336'; // Red
    return theme.palette.grey[500];
  };

  const currentStepIndex = steps.findIndex(step => step.status === (order.OrderStatus === 'on the way' ? 'dispatch' : order.OrderStatus?.toLowerCase())) || 0;
  // Fallback for status matching if exact string differs
  const normalizedStatus = order.OrderStatus?.toLowerCase() === 'on the way' ? 'dispatch' : order.OrderStatus?.toLowerCase();

  const activeColor = getStatusColor(order.OrderStatus);

  return (
    <>
      <Card
        elevation={0}
        sx={{
          mb: 2,
          borderRadius: 4,
          background: '#fff',
          border: '1px solid',
          borderColor: hasRecentUpdate ? activeColor : 'rgba(0,0,0,0.08)',
          boxShadow: hasRecentUpdate
            ? `0 8px 30px ${activeColor}20`
            : '0 4px 20px rgba(0,0,0,0.05)',
          overflow: 'hidden',
          position: 'relative',
          transition: 'all 0.3s ease',
          '&:hover': {
            transform: 'translateY(-2px)',
            boxShadow: '0 8px 25px rgba(0,0,0,0.08)'
          }
        }}
      >
        {/* Realtime Active Indicator Stip */}
        <Box sx={{
          height: 4,
          width: '100%',
          bgcolor: `${activeColor}20`,
          position: 'relative',
          overflow: 'hidden'
        }}>
          <Box sx={{
            height: '100%',
            width: '100%',
            bgcolor: activeColor,
            position: 'absolute',
            animation: hasRecentUpdate ? `${shimmer} 2s linear infinite` : 'none',
            background: hasRecentUpdate
              ? `linear-gradient(90deg, ${activeColor} 0%, #fff 50%, ${activeColor} 100%)`
              : activeColor,
            backgroundSize: '200% 100%'
          }} />
        </Box>

        <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
          <Grid container spacing={2} alignItems="center">

            {/* Left: Icon & Order Info */}
            <Grid item xs={12} sm={8}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Avatar sx={{
                  bgcolor: `${activeColor}15`,
                  color: activeColor,
                  width: 56,
                  height: 56,
                  animation: isActiveStatus(order.OrderStatus) ? `${pulsingAnimation} 2s infinite` : 'none'
                }}>
                  {steps.find(s => s.status === normalizedStatus)?.icon || <RestaurantIcon />}
                </Avatar>

                <Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                    <Typography variant="h6" sx={{ fontWeight: 800, color: '#2d3436' }}>
                      {order.OrderStatus === 'dispatch' ? 'On The Way' : order.OrderStatus}
                    </Typography>
                    {timeRemaining && (
                      <Chip
                        icon={<TimerIcon style={{ fontSize: 14 }} />}
                        label={`${timeRemaining.minutes}m left`}
                        size="small"
                        sx={{
                          bgcolor: activeColor,
                          color: '#fff',
                          fontWeight: 700,
                          fontSize: '0.75rem',
                          height: 24
                        }}
                      />
                    )}
                  </Box>
                  <Typography variant="body2" sx={{ color: '#636e72', fontWeight: 500, mt: 0.5 }}>
                    Order #{order._id?.slice(-5).toUpperCase()} • {order.orderItems?.length} Items • ₹{order.totalAmount || order.orderAmount}
                  </Typography>
                </Box>
              </Box>
            </Grid>

            {/* Right: Actions */}
            <Grid item xs={12} sm={4} sx={{ textAlign: { xs: 'left', sm: 'right' } }}>
              <Button
                variant="outlined"
                endIcon={<ArrowForwardIosIcon fontSize="small" />}
                onClick={() => setDetailsDialogOpen(true)}
                sx={{
                  borderRadius: 50,
                  textTransform: 'none',
                  fontWeight: 700,
                  color: activeColor,
                  borderColor: `${activeColor}50`,
                  px: 3,
                  '&:hover': {
                    bgcolor: `${activeColor}10`,
                    borderColor: activeColor
                  }
                }}
              >
                Track / Details
              </Button>
            </Grid>

            {/* Bottom: Compact Progress Bar */}
            <Grid item xs={12} sx={{ mt: 1 }}>
              <Box sx={{ position: 'relative', px: 1 }}>
                {/* Progress Line */}
                <Box sx={{
                  height: 4,
                  bgcolor: '#f1f2f6',
                  borderRadius: 2,
                  position: 'absolute',
                  top: 24,
                  left: 20,
                  right: 20,
                  zIndex: 0
                }}>
                  <Box sx={{
                    height: '100%',
                    width: `${(Math.min(currentStepIndex, 3) / 3) * 100}%`,
                    bgcolor: activeColor,
                    borderRadius: 2,
                    transition: 'width 0.5s ease'
                  }} />
                </Box>

                {/* Steps */}
                <Box sx={{ display: 'flex', justifyContent: 'space-between', position: 'relative', zIndex: 1 }}>
                  {steps.slice(0, 4).map((step, index) => {
                    const isCompleted = index <= currentStepIndex;
                    const isActive = index === currentStepIndex;

                    return (
                      <Box key={step.status} sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
                        <Box sx={{
                          width: 32,
                          height: 32,
                          borderRadius: '50%',
                          bgcolor: isCompleted ? activeColor : '#fff',
                          border: `2px solid ${isCompleted ? activeColor : '#dfe6e9'}`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: isCompleted ? '#fff' : '#b2bec3',
                          transition: 'all 0.3s ease',
                          boxShadow: isActive ? `0 0 0 4px ${activeColor}30` : 'none'
                        }}>
                          {React.cloneElement(step.icon, { fontSize: 'small' })}
                        </Box>
                        <Typography variant="caption" sx={{
                          color: isCompleted ? '#2d3436' : '#b2bec3',
                          fontWeight: isActive ? 700 : 500,
                          display: { xs: isActive ? 'block' : 'none', sm: 'block' } // Hide non-active labels on very small screens if needed
                        }}>
                          {step.label}
                        </Typography>
                      </Box>
                    );
                  })}
                </Box>
              </Box>
            </Grid>

          </Grid>
        </CardContent>
      </Card>

      {/* Details Dialog - Keeping it mostly similar but cleaning up styles */}
      <Dialog
        open={detailsDialogOpen}
        onClose={() => setDetailsDialogOpen(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: { borderRadius: 3, overflow: 'hidden' }
        }}
      >
        <DialogTitle sx={{ bgcolor: activeColor, color: '#fff', display: 'flex', alignItems: 'center', gap: 1, py: 2 }}>
          <Box sx={{ flex: 1 }}>
            <Typography variant="h6" fontWeight="bold">Order Details</Typography>
            <Typography variant="caption" sx={{ opacity: 0.9 }}>#{order._id?.toUpperCase()}</Typography>
          </Box>
          <IconButton onClick={() => setDetailsDialogOpen(false)} size="small" sx={{ color: 'white' }}>
            <ArrowForwardIosIcon sx={{ transform: 'rotate(90deg)' }} />
          </IconButton>
        </DialogTitle>

        <DialogContent sx={{ p: 3 }}>
          {/* Status Banner */}
          <Box sx={{
            bgcolor: `${activeColor}10`,
            p: 2,
            borderRadius: 2,
            display: 'flex',
            alignItems: 'center',
            gap: 2,
            mb: 3,
            border: '1px solid',
            borderColor: `${activeColor}30`
          }}>
            <Avatar sx={{ bgcolor: activeColor }}>
              {steps.find(s => s.status === normalizedStatus)?.icon}
            </Avatar>
            <Box>
              <Typography variant="subtitle1" fontWeight="bold" color={activeColor}>
                {order.OrderStatus === 'dispatch' ? 'Out for Delivery' : order.OrderStatus}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {timeRemaining ? `Arriving in ~${timeRemaining.minutes} mins` : 'Updates will appear here'}
              </Typography>
            </Box>
          </Box>

          {/* Items */}
          <Typography variant="overline" color="text.secondary" fontWeight="bold">Items Ordered</Typography>
          <Stack spacing={2} sx={{ mb: 3, mt: 1 }}>
            {order.orderItems?.map((item, i) => (
              <Box key={i} sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="body2" fontWeight="600">{item.dishId?.DishName}</Typography>
                  <Typography variant="caption" color="text.secondary">x{item.quantity}</Typography>
                </Box>
                <Typography variant="body2" fontWeight="600">₹{item.price || item.dishId?.DishPrice}</Typography>
              </Box>
            ))}
            <Divider />
            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <Typography variant="subtitle1" fontWeight="bold">Total</Typography>
              <Typography variant="subtitle1" fontWeight="bold" color="primary">₹{order.totalAmount || order.orderAmount}</Typography>
            </Box>
          </Stack>

          {/* Delivery Info */}
          <Grid container spacing={2}>
            {order.rider && (
              <Grid item xs={12}>
                <Box sx={{ p: 2, bgcolor: '#f8f9fa', borderRadius: 2 }}>
                  <Typography variant="overline" color="text.secondary">Delivery Partner</Typography>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <PersonIcon color="action" />
                      <Typography variant="body2" fontWeight="600">{order.rider.name}</Typography>
                    </Box>
                    <IconButton size="small" color="primary" href={`tel:${order.rider.phone}`}>
                      <PhoneIcon />
                    </IconButton>
                  </Box>
                </Box>
              </Grid>
            )}
            <Grid item xs={12}>
              <Box sx={{ p: 2, bgcolor: '#f8f9fa', borderRadius: 2 }}>
                <Typography variant="overline" color="text.secondary">Delivery Location</Typography>
                <Box sx={{ display: 'flex', gap: 1 }}>
                  <LocationOnIcon fontSize="small" color="action" />
                   <Typography variant="body2" sx={{
                                              color: '#1565c0',
                                              lineHeight: 1.4,
                                              fontWeight: 500
                                            }}>
                                              {order.deliveryAddress.fullAddress || `${order.deliveryAddress.street}, ${order.deliveryAddress.city}, ${order.deliveryAddress.state} ${order.deliveryAddress.zipCode}`}
                                            </Typography>
                </Box>
              </Box>
            </Grid>
          </Grid>

        </DialogContent>
      </Dialog>
    </>
  );
};

// Helper for animations
const isActiveStatus = (status) => ['preparing', 'ready', 'dispatch'].includes(status?.toLowerCase());

export default OrderTracking;
