import {
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  Typography,
  Alert,
  Chip,
  Divider,
  CircularProgress,
  Snackbar,
  Paper,
  Tabs,
  Tab,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextField,
  InputAdornment,
  IconButton,
  Tooltip,
  Fade,
  useTheme,
  useMediaQuery
} from '@mui/material';
import React, { useEffect, useState, useRef } from 'react';
import { useSelector } from 'react-redux';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import HourglassBottomIcon from '@mui/icons-material/HourglassBottom';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import RestaurantIcon from '@mui/icons-material/Restaurant';
import DeliveryDiningIcon from '@mui/icons-material/DeliveryDining';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import ReceiptIcon from '@mui/icons-material/Receipt';
import SearchIcon from '@mui/icons-material/Search';
import FilterListIcon from '@mui/icons-material/FilterList';
import RefreshIcon from '@mui/icons-material/Refresh';
import StarIcon from '@mui/icons-material/Star';
import VolumeUpIcon from '@mui/icons-material/VolumeUp';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import PersonIcon from '@mui/icons-material/Person';
import PhoneIcon from '@mui/icons-material/Phone';
import { keyframes } from '@mui/system';
import ReviewForm from './ReviewForm';
import OrderTracking from './OrderTracking';
import { useSocket } from '../context/SocketContext';
import api from '../utils/axiosConfig';
import { useNavigate } from 'react-router-dom';

// Add pulsing border animation
const pulsingBorder = keyframes`
  0% {
    border-color: rgba(255, 0, 0, 0.7);
    box-shadow: 0 4px 20px rgba(255, 0, 0, 0.2);
  }
  50% {
    border-color: rgba(255, 0, 0, 0.3);
    box-shadow: 0 4px 20px rgba(255, 0, 0, 0.4);
  }
  100% {
    border-color: rgba(255, 0, 0, 0.7);
    box-shadow: 0 4px 20px rgba(255, 0, 0, 0.2);
  }
`;

// Add glowing animation for preparing status
const glowingStatus = keyframes`
  0% {
    transform: scale(1);
    opacity: 1;
  }
  50% {
    transform: scale(1.05);
    opacity: 0.8;
  }
  100% {
    transform: scale(1);
    opacity: 1;
  }
`;

const Orders = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  // Get current user from Redux store
  const { userData, isLogin } = useSelector((state) => state.user);

  // Socket context for real-time updates
  const { orderUpdates, playNotificationSound, isAudioEnabled } = useSocket();

  const [AllOrder, setAllOrder] = useState([]);
  const [filteredOrders, setFilteredOrders] = useState([]);
  const [opendialog, setopendialog] = useState(false);
  const [selectedDish, setselectedDish] = useState();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('all');

  // Review related state
  const [reviewDialogOpen, setReviewDialogOpen] = useState(false);
  const [selectedOrderForReview, setSelectedOrderForReview] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [timeUpdate, setTimeUpdate] = useState(0); // For real-time countdown

  const opendialogbox = () => {
    setopendialog(true);
  };

  const closedialogbox = () => {
    setopendialog(false);
  };

  // Handle real-time order status updates
  const handleOrderStatusUpdate = (update) => {
    console.log('🔄 Orders component received update:', update);
    setAllOrder(prevOrders =>
      prevOrders.map(order => {
        if (order._id === update.orderId) {
          console.log('✅ Updating order:', order._id, 'with rider:', update.rider);
          return {
            ...order,
            OrderStatus: update.status,
            estimatedDeliveryTime: update.estimatedDeliveryTime,
            rider: update.rider ? update.rider : order.rider // Merge rider details if available
          };
        }
        return order;
      })
    );
  };

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const result = await api.get(`/orders?customerId=${userData._id}`);
        console.log("ORDER", result.data);

        // Normalize rider data from API response
        const normalizedOrders = result.data.map(order => ({
          ...order,
          rider: order.assignedRider || order.rider // Map assignedRider to rider for consistency
        }));

        setAllOrder(normalizedOrders);
        setFilteredOrders(normalizedOrders);
        setLoading(false);
      } catch (error) {
        console.log("Error fetching orders:", error);
        setError("Failed to load orders");
        setLoading(false);
      }
    };

    if (isLogin && userData?._id) {
      fetchOrders();
    } else {
      setLoading(false);
      setError("Please login to view your orders");
    }
  }, [isLogin, userData?._id]);

  // Fetch reviews to check which orders have been reviewed
  useEffect(() => {
    const fetchReviews = async () => {
      try {
        console.log('🔄 Fetching initial reviews...');
        const response = await api.get("/reviews/displayreviews");
        console.log('📝 Initial reviews data:', response.data);
        setReviews(response.data);
      } catch (error) {
        console.error("Error fetching reviews:", error);
      }
    };

    if (isLogin && userData?._id) {
      fetchReviews();
    }
  }, [isLogin, userData?._id]);

  // Real-time countdown timer for rating window
  useEffect(() => {
    const interval = setInterval(() => {
      setTimeUpdate(prev => prev + 1);
    }, 60000); // Update every minute

    return () => clearInterval(interval);
  }, []);

  // Check if an order has already been reviewed
  const hasOrderBeenReviewed = (orderId) => {
    if (!orderId || !reviews || reviews.length === 0) {
      console.log('🔍 hasOrderBeenReviewed: No reviews or orderId', { orderId, reviewsCount: reviews?.length });
      return false;
    }

    // Try different possible data structures
    const isReviewed = reviews.some(review => {
      // Check if review.OrderId is a string (direct ID)
      if (typeof review.OrderId === 'string' && review.OrderId === orderId) {
        console.log('✅ Found review with string OrderId:', review);
        return true;
      }
      // Check if review.OrderId is an object with _id
      if (review.OrderId && typeof review.OrderId === 'object' && review.OrderId._id === orderId) {
        console.log('✅ Found review with object OrderId:', review);
        return true;
      }
      // Check if review has orderId field directly
      if (review.orderId === orderId) {
        console.log('✅ Found review with orderId field:', review);
        return true;
      }
      // Check if review has _id field that matches orderId
      if (review._id === orderId) {
        console.log('✅ Found review with _id field:', review);
        return true;
      }
      return false;
    });

    console.log('🔍 hasOrderBeenReviewed result:', { orderId, isReviewed, reviewsCount: reviews.length });
    return isReviewed;
  };

  // Get the review for a specific order
  const getOrderReview = (orderId) => {
    if (!orderId || !reviews || reviews.length === 0) return null;

    return reviews.find(review => {
      // Check if review.OrderId is a string (direct ID)
      if (typeof review.OrderId === 'string' && review.OrderId === orderId) {
        return true;
      }
      // Check if review.OrderId is an object with _id
      if (review.OrderId && typeof review.OrderId === 'object' && review.OrderId._id === orderId) {
        return true;
      }
      // Check if review has orderId field directly
      if (review.orderId === orderId) {
        return true;
      }
      // Check if review has _id field that matches orderId
      if (review._id === orderId) {
        return true;
      }
      return false;
    });
  };

  // Check if order is within 24 hours of delivery
  const isWithinRatingWindow = (orderDate, orderStatus) => {
    if (orderStatus?.toLowerCase() !== 'delivered') return false;

    const deliveryTime = new Date(orderDate);
    const currentTime = new Date();
    const timeDifference = currentTime - deliveryTime;
    const hoursDifference = timeDifference / (1000 * 60 * 60);

    return hoursDifference <= 24;
  };

  // Get remaining time for rating
  const getRemainingRatingTime = (orderDate) => {
    const deliveryTime = new Date(orderDate);
    const currentTime = new Date();
    const timeDifference = deliveryTime.getTime() + (24 * 60 * 60 * 1000) - currentTime.getTime();

    if (timeDifference <= 0) return null;

    const hours = Math.floor(timeDifference / (1000 * 60 * 60));
    const minutes = Math.floor((timeDifference % (1000 * 60 * 60)) / (1000 * 60));

    // Use timeUpdate to trigger re-render
    timeUpdate; // eslint-disable-line no-unused-expressions

    if (hours > 0) {
      return `${hours}h ${minutes}m left`;
    } else {
      return `${minutes}m left`;
    }
  };

  // Check if rating window is about to expire (last hour)
  const isRatingWindowExpiring = (orderDate) => {
    const deliveryTime = new Date(orderDate);
    const currentTime = new Date();
    const timeDifference = deliveryTime.getTime() + (24 * 60 * 60 * 1000) - currentTime.getTime();
    const hoursDifference = timeDifference / (1000 * 60 * 60);

    return hoursDifference <= 1 && hoursDifference > 0;
  };

  // Filter orders based on search, status, and date filters
  useEffect(() => {
    let filtered = [...AllOrder];

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(order =>
        order._id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.customerId?.CustomerName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.orderItems?.some(item =>
          item.dishId?.DishName?.toLowerCase().includes(searchTerm.toLowerCase())
        )
      );
    }

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(order =>
        order.OrderStatus?.toLowerCase() === statusFilter.toLowerCase()
      );
    }

    // Date filter
    if (dateFilter !== 'all') {
      const now = new Date();
      const orderDate = new Date();

      switch (dateFilter) {
        case 'today':
          filtered = filtered.filter(order => {
            const orderDate = new Date(order.OrderDate);
            return orderDate.toDateString() === now.toDateString();
          });
          break;
        case 'week':
          const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          filtered = filtered.filter(order => {
            const orderDate = new Date(order.OrderDate);
            return orderDate >= weekAgo;
          });
          break;
        case 'month':
          const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
          filtered = filtered.filter(order => {
            const orderDate = new Date(order.OrderDate);
            return orderDate >= monthAgo;
          });
          break;
        default:
          break;
      }
    }

    setFilteredOrders(filtered);
  }, [AllOrder, searchTerm, statusFilter, dateFilter]);

  const handleRefreshOrders = async () => {
    if (!userData?._id) {
      setError("Please login to refresh your orders");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      console.log("Refreshing orders for user:", userData._id);
      const result = await api.get(`/orders?customerId=${userData._id}`);
      console.log("Refreshed orders:", result.data);
      setAllOrder(result.data);
      setFilteredOrders(result.data);
    } catch (error) {
      console.log("Error refreshing orders:", error);
      setError("Failed to refresh orders");
    } finally {
      setLoading(false);
    }
  };

  // Test notification sound
  const handleTestSound = () => {
    if (playNotificationSound) {
      playNotificationSound();
      console.log('🔊 Testing notification sound...');
    }
  };

  // Review functions
  const handleOpenReview = (order) => {
    setSelectedOrderForReview(order);
    setReviewDialogOpen(true);
  };

  const handleCloseReview = () => {
    setReviewDialogOpen(false);
    setSelectedOrderForReview(null);
  };

  const handleReviewSubmitted = () => {
    // Close the review dialog
    setReviewDialogOpen(false);
    setSelectedOrderForReview(null);

    // Refresh orders and reviews after review submission
    handleRefreshOrders();

    // Refresh reviews list with delay to ensure backend has processed the review
    setTimeout(async () => {
      try {
        console.log('🔄 Fetching updated reviews...');
        const response = await api.get("/reviews/displayreviews");
        console.log('📝 Updated reviews data:', response.data);
        setReviews(response.data);
      } catch (error) {
        console.error("Error fetching reviews:", error);
      }
    }, 1000); // Wait 1 second for backend to process
  };

  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
  };

  const clearFilters = () => {
    setSearchTerm('');
    setStatusFilter('all');
    setDateFilter('all');
  };

  const handleViewReceipt = (order) => {
    const orderNumber = order._id ? `ORD${order._id.slice(-5).toUpperCase()}` : 'Unknown';
    const receiptWindow = window.open('', '_blank', 'width=800,height=600');

    const receiptContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Receipt - Order ${orderNumber}</title>
        <style>
          body {
            font-family: 'Arial', sans-serif;
            margin: 0;
            padding: 20px;
            background: white;
            color: #333;
            line-height: 1.6;
          }
          .receipt-header {
            text-align: center;
            border-bottom: 3px solid #1976d2;
            padding-bottom: 15px;
            margin-bottom: 25px;
          }
          .restaurant-name {
            font-size: 28px;
            font-weight: bold;
            color: #1976d2;
            margin-bottom: 5px;
          }
          .receipt-title {
            font-size: 20px;
            font-weight: bold;
            margin-bottom: 5px;
          }
          .receipt-subtitle {
            font-size: 14px;
            color: #666;
            margin-bottom: 10px;
          }
          .order-info {
            margin-bottom: 25px;
            padding: 15px;
            background: #f8f9fa;
            border-radius: 8px;
            border-left: 4px solid #1976d2;
          }
          .info-row {
            display: flex;
            justify-content: space-between;
            margin-bottom: 8px;
            align-items: center;
          }
          .info-label {
            font-weight: 600;
            color: #555;
          }
          .info-value {
            font-weight: 700;
            color: #1976d2;
          }
          .customer-info {
            margin-bottom: 25px;
            padding: 15px;
            background: #e3f7ff;
            border-radius: 8px;
            border: 1px solid #1976d2;
          }
          .items-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 25px;
            box-shadow: 0 2px 8px rgba(0,0,0,0.1);
          }
          .items-table th, .items-table td {
            border: 1px solid #ddd;
            padding: 12px;
            text-align: left;
          }
          .items-table th {
            background: #1976d2;
            color: white;
            font-weight: 700;
          }
          .items-table tr:nth-child(even) {
            background: #f8f9fa;
          }
          .special-instructions {
            margin-bottom: 25px;
            padding: 15px;
            background: #fff3e0;
            border: 2px solid #ff9800;
            border-radius: 8px;
          }
          .special-instructions h4 {
            margin: 0 0 10px 0;
            color: #e65100;
            display: flex;
            align-items: center;
            gap: 8px;
          }
          .total-section {
            border-top: 2px solid #1976d2;
            padding-top: 20px;
            margin-top: 25px;
          }
          .total-row {
            display: flex;
            justify-content: space-between;
            margin-bottom: 10px;
            font-size: 16px;
          }
          .final-total {
            font-size: 20px;
            font-weight: 900;
            color: #1976d2;
            border-top: 2px solid #1976d2;
            padding-top: 10px;
            margin-top: 10px;
          }
          .footer {
            text-align: center;
            margin-top: 40px;
            padding-top: 20px;
            border-top: 1px solid #ddd;
            color: #666;
          }
          .footer h3 {
            color: #1976d2;
            margin-bottom: 10px;
          }
          .qr-section {
            text-align: center;
            margin: 20px 0;
            padding: 20px;
            background: #f8f9fa;
            border-radius: 8px;
          }
          .qr-placeholder {
            width: 100px;
            height: 100px;
            background: #ddd;
            margin: 0 auto 10px;
            display: flex;
            align-items: center;
            justify-content: center;
            border-radius: 8px;
            font-size: 12px;
            color: #666;
          }
          @media print {
            body { margin: 0; }
            .no-print { display: none; }
            .receipt-header { border-bottom-color: #000; }
            .restaurant-name { color: #000; }
            .info-value { color: #000; }
            .items-table th { background: #000; }
            .final-total { color: #000; }
            .footer h3 { color: #000; }
          }
        </style>
      </head>
      <body>
        <div class="receipt-header">
          <div class="restaurant-name">NEW REGAL PALACE</div>
          <div class="receipt-title">CUSTOMER RECEIPT</div>
          <div class="receipt-subtitle">Thank you for your order!</div>
          <div style="font-size: 12px; color: #666; margin-top: 5px;">
            Generated on: ${new Date().toLocaleString()}
          </div>
        </div>

        <div class="order-info">
          <div class="info-row">
            <span class="info-label">Order Number:</span>
            <span class="info-value">${orderNumber}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Order Date:</span>
            <span class="info-value">${new Date(order?.OrderDate || new Date()).toLocaleString()}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Order Status:</span>
            <span class="info-value">${order?.OrderStatus?.toUpperCase() || 'PLACED'}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Payment Method:</span>
            <span class="info-value">${order?.paymentMethod || 'Cash'}</span>
          </div>
        </div>

        <div class="customer-info">
          <div class="info-row">
            <span class="info-label">Customer Name:</span>
            <span class="info-value">${order?.customerId?.CustomerName || 'Customer'}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Contact Number:</span>
            <span class="info-value">${order?.customerId?.CustomerMob || 'N/A'}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Order Status:</span>
            <span class="info-value">${order?.OrderStatus?.toUpperCase() || 'PLACED'}</span>
          </div>
        </div>

        <table class="items-table">
          <thead>
            <tr>
              <th>Qty</th>
              <th>Item</th>
              <th>Price</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            ${order?.orderItems?.map(item => `
              <tr>
                <td>${item.quantity}</td>
                <td>${item.dishId?.DishName || 'Unknown Dish'}</td>
                <td>₹${Number(item.price || item.dishId?.DishPrice || 0).toFixed(2)}</td>
                <td>₹${Number(item.quantity * (item.price || item.dishId?.DishPrice || 0)).toFixed(2)}</td>
              </tr>
            `).join('') || '<tr><td colspan="4">No items</td></tr>'}
          </tbody>
        </table>

        ${order?.specialInstructions ? `
          <div class="special-instructions">
            <h4>📝 Special Instructions</h4>
            <p><strong>"${order.specialInstructions}"</strong></p>
          </div>
        ` : ''}

        ${order?.OrderStatus?.toLowerCase() === 'cancelled' && order?.cancellationReason ? `
          <div class="special-instructions" style="background: #ffebee; border: 2px solid #f44336; border-left: 4px solid #f44336;">
            <h4 style="color: #c62828;">❌ Cancellation Reason</h4>
            <p><strong>"${order.cancellationReason}"</strong></p>
          </div>
        ` : ''}

        <div class="total-section">
          <div class="total-row">
            <span>Subtotal:</span>
            <span>₹${Number(order?.totalAmount || order?.orderAmount || order?.OrderAmount || 0).toFixed(2)}</span>
          </div>
          <div class="total-row">
            <span>Packaging Charges:</span>
            <span>₹${Number(order?.packagingCharges || 0).toFixed(2)}</span>
          </div>
          <div class="total-row">
            <span>Delivery Charges:</span>
            <span>₹${Number(order?.deliveryCharges || 0).toFixed(2)}</span>
          </div>
          ${order?.appliedCoupon ? `
            <div class="total-row" style="color: #4caf50;">
              <span>Discount (${order.appliedCoupon.code}):</span>
              <span>-₹${Number(order.appliedCoupon.discount || 0).toFixed(2)}</span>
            </div>
          ` : ''}
          <div class="total-row final-total">
            <span>Total Amount:</span>
            <span>₹${Number(order?.totalAmount || order?.orderAmount || order?.OrderAmount || 0).toFixed(2)}</span>
          </div>
        </div>

        <div class="qr-section">
          <div class="qr-placeholder">QR Code</div>
          <div style="font-size: 12px; color: #666;">
            Scan to track your order
          </div>
        </div>

        <div class="footer">
          <h3>Thank you for choosing New Regal Palace!</h3>
          <p>We hope you enjoy your meal. For any queries, please contact us.</p>
          <p><strong>Contact:</strong> +91-1234567890 | <strong>Email:</strong> support@newregalpalace.com</p>
          <p style="font-size: 12px; margin-top: 15px;">
            This is a computer-generated receipt. No signature required.
          </p>
        </div>

        <div class="no-print" style="text-align: center; margin-top: 30px;">
          <button onclick="window.print()" style="padding: 12px 24px; font-size: 16px; background: #1976d2; color: white; border: none; border-radius: 6px; cursor: pointer; margin-right: 10px;">
            🖨️ Print Receipt
          </button>
          <button onclick="window.close()" style="padding: 12px 24px; font-size: 16px; background: #666; color: white; border: none; border-radius: 6px; cursor: pointer;">
            ❌ Close
          </button>
        </div>
      </body>
      </html>
    `;

    receiptWindow.document.write(receiptContent);
    receiptWindow.document.close();
    receiptWindow.focus();
  };

  // Sort orders by date and split into active and past orders
  const sortedOrders = filteredOrders.sort((a, b) => new Date(b.OrderDate) - new Date(a.OrderDate));

  const activeOrders = sortedOrders.filter(order =>
    !['delivered', 'cancelled'].includes(order.OrderStatus.toLowerCase())
  );

  const pastOrders = sortedOrders.filter(order =>
    ['delivered', 'cancelled'].includes(order.OrderStatus.toLowerCase())
  );

  // Get status icon based on order status
  const getStatusIcon = (status) => {
    const statusLower = status.toLowerCase();
    switch (statusLower) {
      case 'preparing':
        return <RestaurantIcon sx={{ color: '#fff' }} />;
      case 'on the way':
        return <DeliveryDiningIcon sx={{ color: '#fff' }} />;
      case 'ready for pickup':
        return <LocalShippingIcon sx={{ color: '#fff' }} />;
      case 'delivered':
        return <CheckCircleIcon sx={{ color: '#fff' }} />;
      case 'cancelled':
        return <CancelIcon sx={{ color: '#fff' }} />;
      default:
        return <AccessTimeIcon sx={{ color: '#fff' }} />;
    }
  };

  // Get status color based on order status
  const getStatusColor = (status) => {
    const statusLower = status.toLowerCase();
    switch (statusLower) {
      case 'preparing':
        return '#ff9800';
      case 'on the way':
        return '#2196f3';
      case 'ready for pickup':
        return '#9c27b0';
      case 'delivered':
        return '#43a047';
      case 'cancelled':
        return '#d32f2f';
      default:
        return '#ffb300';
    }
  };

  // Prevent navigation blocking
  useEffect(() => {
    const handleBeforeUnload = (e) => {
      // Don't prevent navigation
      return undefined;
    };

    const handlePopState = (e) => {
      // Allow navigation
      console.log('🧪 Pop state detected, allowing navigation...');
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  if (loading) {
    return (
      <Box sx={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        bgcolor: '#f7fafd'
      }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        p: 3,
        bgcolor: '#f7fafd',
        textAlign: 'center'
      }}>
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
        <Button
          variant="contained"
          onClick={() => window.location.reload()}
          sx={{
            mt: 2,
            bgcolor: '#60b246',
            '&:hover': {
              bgcolor: '#4a9e3f'
            }
          }}
        >
          Retry
        </Button>
      </Box>
    );
  }

  return (
    <Box sx={{ display: "flex", flexDirection: "column", minHeight: '100vh', bgcolor: '#f7fafd' }}>
      {/* Header Section */}
      <Paper sx={{
        p: 3,
        mb: 3,
        borderRadius: 0,
        background: 'linear-gradient(135deg,rgb(0, 76, 255) 0%,rgb(0, 153, 255) 100%)',
        color: 'white'
      }}>
        <Box sx={{
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          alignItems: { xs: 'flex-start', md: 'center' },
          justifyContent: 'space-between',
          gap: 2
        }}>
          <Box>
            <Typography
              variant="h5"
              sx={{
                fontWeight: 600,
                letterSpacing: 1.5,
                mb: 1
              }}
            >
              My Orders
            </Typography>
            <Typography variant="body1" sx={{ opacity: 0.9 }}>
              Welcome back, {userData?.CustomerName || 'Customer'}!
              Track your orders and view order history.
            </Typography>
          </Box>

          <Box sx={{ display: 'flex', gap: 1 }}>
            <Tooltip title="Refresh Orders">
              <IconButton
                onClick={handleRefreshOrders}
                sx={{
                  bgcolor: 'rgba(255,255,255,0.1)',
                  color: 'white',
                  '&:hover': { bgcolor: 'rgba(255,255,255,0.2)' }
                }}
              >
                <RefreshIcon />
              </IconButton>
            </Tooltip>



            {isAudioEnabled && (
              <Tooltip title="Test Notification Sound">
                <IconButton
                  onClick={handleTestSound}
                  sx={{
                    bgcolor: 'rgba(255,255,255,0.1)',
                    color: 'white',
                    '&:hover': { bgcolor: 'rgba(255,255,255,0.2)' }
                  }}
                >
                  <VolumeUpIcon />
                </IconButton>
              </Tooltip>
            )}
          </Box>
        </Box>
      </Paper>

      <Box sx={{ padding: { xs: 1, sm: 3 }, maxWidth: 1200, mx: 'auto', pb: { xs: 10, sm: 10 } }}>
        {!isLogin ? (
          <Alert severity="warning" sx={{ mb: 3 }}>
            Please login to view your orders
          </Alert>
        ) : filteredOrders.length === 0 && !loading ? (
          <Alert severity="info" sx={{ mb: 3 }}>
            No orders found. {searchTerm || statusFilter !== 'all' || dateFilter !== 'all' ? 'Try clearing your filters.' : 'Start ordering to see your orders here!'}
          </Alert>
        ) : (
          <>

            {/* Tabs */}
            <Paper sx={{ mb: 3, borderRadius: 3 }}>
              <Tabs
                value={activeTab}
                onChange={handleTabChange}
                variant="fullWidth"
                sx={{
                  '& .MuiTab-root': {
                    fontWeight: 600,
                    fontSize: '1rem',
                    minHeight: 64
                  }
                }}
              >
                <Tab
                  label={
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <AccessTimeIcon />
                      Active ({activeOrders.length})
                    </Box>
                  }
                />
                <Tab
                  label={
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <CheckCircleIcon />
                      Past ({pastOrders.length})
                    </Box>
                  }
                />
              </Tabs>
            </Paper>

            {/* Orders Content */}
            <Fade in timeout={500}>
              <Box>
                {activeTab === 0 && (
                  <Grid container spacing={3}>
                    {activeOrders.length === 0 ? (
                      <Grid item xs={12}>
                        <Paper sx={{
                          p: 4,
                          textAlign: 'center',
                          bgcolor: 'grey.50',
                          borderRadius: 3
                        }}>
                          <AccessTimeIcon sx={{ fontSize: 64, color: 'grey.400', mb: 2 }} />
                          <Typography variant="h6" color="text.secondary" sx={{ mb: 1 }}>
                            No Active Orders
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            You don't have any active orders at the moment.
                          </Typography>
                        </Paper>
                      </Grid>
                    ) : (
                      activeOrders.map((item) => (
                        <Grid item xs={12} key={item._id}>
                          <OrderTracking
                            order={item}
                            onStatusUpdate={handleOrderStatusUpdate}
                          />
                        </Grid>
                      ))
                    )}
                  </Grid>
                )}

                {activeTab === 1 && (
                  <Grid container spacing={3}>
                    {pastOrders.length === 0 ? (
                      <Grid item xs={12}>
                        <Paper sx={{
                          p: 4,
                          textAlign: 'center',
                          bgcolor: 'grey.50',
                          borderRadius: 3
                        }}>
                          <CheckCircleIcon sx={{ fontSize: 64, color: 'grey.400', mb: 2 }} />
                          <Typography variant="h6" color="text.secondary" sx={{ mb: 1 }}>
                            No Past Orders
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            You don't have any completed or cancelled orders yet.
                          </Typography>
                        </Paper>
                      </Grid>
                    ) : (
                      pastOrders.map((item) => (
                        <Grid item xs={12} key={item._id}>
                          <Card sx={{
                            display: 'flex',
                            flexDirection: { xs: 'column', sm: 'row' },
                            alignItems: 'stretch',
                            borderRadius: 4,
                            boxShadow: '0 2px 12px rgba(0,0,0,0.05)',
                            bgcolor: '#fff',
                            p: 2.5,
                            mb: 2,
                            maxWidth: 800,
                            mx: 'auto',
                            position: 'relative',
                            overflow: 'visible',
                            transition: 'all 0.3s ease',
                            border: '1px solid #f0f0f0',
                            '&:hover': {
                              transform: 'translateY(-4px)',
                              boxShadow: '0 8px 24px rgba(0,0,0,0.1)',
                              borderColor: '#e0e0e0'
                            },
                          }}>
                            {/* Info Section */}
                            <Box sx={{ flex: 1, pr: { sm: 2 }, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                                <Chip
                                  icon={getStatusIcon(item.OrderStatus)}
                                  label={item.OrderStatus}
                                  sx={{
                                    bgcolor: getStatusColor(item.OrderStatus),
                                    color: '#fff',
                                    fontWeight: 700,
                                    fontSize: 13
                                  }}
                                />
                                <Typography variant="subtitle2" sx={{
                                  color: '#ff2e63',
                                  fontWeight: 800,
                                  fontSize: 16
                                }}>
                                  #{item._id ? `ORD${item._id.slice(-5).toUpperCase()}` : 'Unknown'}
                                </Typography>
                              </Box>

                              {/* Cancellation Reason for cancelled orders */}
                              {item.OrderStatus?.toLowerCase() === 'cancelled' && item.cancellationReason && (
                                <Box sx={{
                                  mb: 1,
                                  p: 1.5,
                                  bgcolor: '#ffebee',
                                  borderRadius: 2,
                                  border: '1px solid #ffcdd2',
                                  borderLeft: '4px solid #f44336'
                                }}>
                                  <Typography variant="body2" sx={{
                                    color: '#c62828',
                                    fontWeight: 600,
                                    fontSize: 13,
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 0.5
                                  }}>
                                    ❌ Cancellation Reason:
                                  </Typography>
                                  <Typography variant="body2" sx={{
                                    color: '#d32f2f',
                                    fontStyle: 'italic',
                                    fontSize: 12,
                                    mt: 0.5,
                                    pl: 1.5
                                  }}>
                                    "{item.cancellationReason}"
                                  </Typography>
                                </Box>
                              )}

                              <Typography variant="body2" sx={{ color: '#666', fontWeight: 500, mb: 0.5 }}>
                                {new Date(item.OrderDate).toLocaleString()}
                              </Typography>
                              <Typography variant="body2" sx={{ color: 'text.primary', fontWeight: 500, mb: 0.5 }}>
                                {item.customerId?.CustomerName} • {item.customerId?.CustomerMob}
                              </Typography>
                              <Divider sx={{ my: 1, display: { xs: 'block', sm: 'none' } }} />

                              {/* Items Preview */}
                              <Box sx={{ mt: 0.5, mb: 1 }}>
                                <Typography variant="body2" sx={{ color: '#222', fontWeight: 600, mb: 0.5 }}>
                                  Items:
                                </Typography>
                                <Typography variant="body2" sx={{
                                  color: '#444',
                                  fontWeight: 500,
                                  maxWidth: 320,
                                  fontSize: 15,
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis'
                                }}>
                                  {item.orderItems?.map((orderItem) =>
                                    `${orderItem.quantity} × ${orderItem.dishId?.DishName || 'Unknown'}`
                                  ).join(', ')}
                                </Typography>
                                <Typography variant="body2" sx={{
                                  color: '#666',
                                  fontWeight: 700,
                                  mt: 1
                                }}>
                                  ₹{Number(item.totalAmount || item.orderAmount || item.OrderAmount || 0).toFixed(2)}
                                </Typography>
                              </Box>

                              <CardActions sx={{ p: 0, mt: 0.5 }}>
                                <Button
                                  variant="outlined"
                                  onClick={() => {
                                    opendialogbox();
                                    setselectedDish(item);
                                  }}
                                  sx={{
                                    borderRadius: 8,
                                    fontWeight: 700,
                                    px: 3,
                                    fontSize: 15,
                                    borderColor: getStatusColor(item.OrderStatus),
                                    color: getStatusColor(item.OrderStatus),
                                    '&:hover': {
                                      borderColor: getStatusColor(item.OrderStatus),
                                      bgcolor: `${getStatusColor(item.OrderStatus)}10`
                                    }
                                  }}
                                >
                                  View Details
                                </Button>

                                {/* Review Button for delivered orders */}
                                {item.OrderStatus?.toLowerCase() === 'delivered' &&
                                  !hasOrderBeenReviewed(item._id) &&
                                  isWithinRatingWindow(item.OrderDate, item.OrderStatus) && (
                                    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.5 }}>
                                      <Button
                                        variant="contained"
                                        startIcon={<StarIcon />}
                                        onClick={() => handleOpenReview(item)}
                                        sx={{
                                          borderRadius: 8,
                                          fontWeight: 700,
                                          px: 3,
                                          fontSize: 15,
                                          bgcolor: isRatingWindowExpiring(item.OrderDate) ? '#d32f2f' : '#ff9800',
                                          '&:hover': {
                                            bgcolor: isRatingWindowExpiring(item.OrderDate) ? '#b71c1c' : '#f57c00'
                                          }
                                        }}
                                      >
                                        Rate Order
                                      </Button>
                                      <Typography variant="caption" sx={{
                                        color: isRatingWindowExpiring(item.OrderDate) ? '#d32f2f' : '#ff6f00',
                                        fontWeight: 600,
                                        fontSize: 11
                                      }}>
                                        {getRemainingRatingTime(item.OrderDate)}
                                      </Typography>
                                    </Box>
                                  )}

                                {/* Show "Rating Expired" for delivered orders outside 24-hour window */}
                                {item.OrderStatus?.toLowerCase() === 'delivered' &&
                                  !hasOrderBeenReviewed(item._id) &&
                                  !isWithinRatingWindow(item.OrderDate, item.OrderStatus) && (
                                    <Chip
                                      label="Rating Expired"
                                      color="default"
                                      variant="outlined"
                                      sx={{
                                        borderRadius: 8,
                                        fontWeight: 700,
                                        px: 2,
                                        fontSize: 15,
                                        opacity: 0.6
                                      }}
                                    />
                                  )}

                                {/* Show review details for delivered orders that have been reviewed */}
                                {item.OrderStatus?.toLowerCase() === 'delivered' && hasOrderBeenReviewed(item._id) && (
                                  <Box sx={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'flex-start',

                                    gap: 1,
                                    p: 1.5,
                                    bgcolor: '#e8f5e8',
                                    borderRadius: 2,
                                    border: '1px solid #4caf50',
                                    minWidth: 200
                                  }}>
                                    <Box sx={{ display: 'flex', alignItems: 'center', flexDirection: 'column', gap: 1 }}>
                                      <Chip
                                        label="Review Submitted"
                                        color="success"
                                        variant="filled"
                                        size="small"
                                        icon={<CheckCircleIcon />}
                                        sx={{
                                          borderRadius: 6,
                                          fontWeight: 700,
                                          fontSize: 12,
                                          bgcolor: '#4caf50'
                                        }}
                                      />
                                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                        {[...Array(5)].map((_, index) => (
                                          <StarIcon
                                            key={index}
                                            sx={{
                                              fontSize: 16,
                                              color: index < getOrderReview(item._id)?.Rating ? '#ffc107' : '#e0e0e0'
                                            }}
                                          />
                                        ))}
                                      </Box>
                                    </Box>
                                    <Typography variant="body2" sx={{
                                      color: '#2e7d32',
                                      fontStyle: 'italic',
                                      fontSize: 13,
                                      lineHeight: 1.4,
                                      maxWidth: 250,
                                      wordWrap: 'break-word',
                                      fontWeight: 500
                                    }}>
                                      "{getOrderReview(item._id)?.Comment || 'No review text'}"
                                    </Typography>
                                    <Typography variant="caption" sx={{
                                      color: '#4caf50',
                                      fontSize: 11,
                                      fontWeight: 600
                                    }}>
                                      ✓ Reviewed on {new Date(getOrderReview(item._id)?.createdAt || new Date()).toLocaleDateString()}
                                    </Typography>
                                  </Box>
                                )}
                              </CardActions>
                            </Box>
                          </Card>
                        </Grid>
                      ))
                    )}
                  </Grid>
                )}
              </Box>
            </Fade>
          </>
        )}

        {/* Dialog for order details */}
        <Dialog
          sx={{
            '& .MuiPaper-root': {
              background: 'rgba(255,255,255,0.95)',
              backdropFilter: 'blur(14px)',
              borderRadius: 2,
              minWidth: { xs: '90vw', sm: 400 },
              maxWidth: 500,
              p: 1
            }
          }}
          open={opendialog}
          onClose={closedialogbox}
        >
          <DialogTitle sx={{
            color: selectedDish ? getStatusColor(selectedDish.OrderStatus) : 'primary.main',
            fontWeight: 800,
            letterSpacing: 1,
            pb: 1
          }}>
            Order Details
          </DialogTitle>
          <DialogContent>
            {selectedDish ? (
              <Box>
                <Box sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1,
                  mb: 2
                }}>
                  <Chip
                    icon={getStatusIcon(selectedDish.OrderStatus)}
                    label={selectedDish.OrderStatus}
                    sx={{
                      bgcolor: getStatusColor(selectedDish.OrderStatus),
                      color: '#fff',
                      fontWeight: 700,
                      fontSize: 13
                    }}
                  />
                  <Typography variant="subtitle2" sx={{
                    color: '#ff2e63',
                    fontWeight: 800,
                    fontSize: 16
                  }}>
                    #{selectedDish._id ? `ORD${selectedDish._id.slice(-5).toUpperCase()}` : 'Unknown'}
                  </Typography>
                </Box>

                <Typography variant="subtitle1" sx={{ color: 'text.primary', fontWeight: 600, mb: 1 }}>
                  {selectedDish.customerId?.CustomerName}
                </Typography>
                <Typography variant="body2" sx={{ color: '#666', mb: 1 }}>
                  {selectedDish.customerId?.CustomerMob}
                </Typography>
                <Typography variant="body2" sx={{
                  color: '#666',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 0.5,
                  mb: 2
                }}>
                  <AccessTimeIcon sx={{ fontSize: 18 }} />
                  {new Date(selectedDish?.OrderDate).toLocaleString()}
                </Typography>

                {/* Rider Information */}
                {(selectedDish.rider || selectedDish.riderName || selectedDish.assignedRider) && (
                  <Box sx={{
                    mb: 2,
                    p: 2,
                    bgcolor: '#fff3e0',
                    borderRadius: 2,
                    border: '1px solid #ff9800',
                    borderLeft: '4px solid #ff9800'
                  }}>
                    <Typography variant="subtitle1" sx={{
                      fontWeight: 700,
                      color: '#e65100',
                      mb: 1,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 0.5
                    }}>
                      <DirectionsCarIcon /> Delivery Partner
                    </Typography>

                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Box sx={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1,
                      }}>
                        <PersonIcon sx={{ color: '#ff9800' }} />
                        <Box>
                          <Typography variant="body1" sx={{
                            color: '#e65100',
                            fontWeight: 700
                          }}>
                            {selectedDish.rider?.name || selectedDish.assignedRider?.name || selectedDish.riderName || 'Rider Assigned'}
                          </Typography>
                          <Typography variant="caption" sx={{ color: '#ff6f00' }}>
                            Your delivery partner
                          </Typography>
                        </Box>
                      </Box>

                      {(selectedDish.rider?.phone || selectedDish.assignedRider?.phone || selectedDish.riderPhone) && (
                        <Button
                          variant="contained"
                          size="small"
                          startIcon={<PhoneIcon />}
                          href={`tel:${selectedDish.rider?.phone || selectedDish.assignedRider?.phone || selectedDish.riderPhone}`}
                          sx={{
                            bgcolor: '#ff9800',
                            color: 'white',
                            borderRadius: 20,
                            textTransform: 'none',
                            fontWeight: 600,
                            '&:hover': {
                              bgcolor: '#f57c00'
                            }
                          }}
                        >
                          Call
                        </Button>
                      )}
                    </Box>
                  </Box>
                )}

                {/* Special Instructions */}
                {selectedDish?.specialInstructions && (
                  <Box sx={{
                    mb: 2,
                    p: 2,
                    bgcolor: '#fff3e0',
                    borderRadius: 2,
                    border: '1px solid #ffb74d',
                    borderLeft: '4px solid #ff9800'
                  }}>
                    <Typography variant="subtitle1" sx={{
                      fontWeight: 700,
                      color: '#e65100',
                      mb: 1,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 0.5
                    }}>
                      📝 Special Instructions:
                    </Typography>
                    <Typography variant="body2" sx={{
                      color: '#bf360c',
                      fontStyle: 'italic',
                      lineHeight: 1.5,
                      p: 1,
                      bgcolor: 'rgba(255,255,255,0.5)',
                      borderRadius: 1
                    }}>
                      "{selectedDish.specialInstructions}"
                    </Typography>
                  </Box>
                )}

                {/* Cancellation Reason for cancelled orders */}
                {selectedDish?.OrderStatus?.toLowerCase() === 'cancelled' && selectedDish?.cancellationReason && (
                  <Box sx={{
                    mb: 2,
                    p: 2,
                    bgcolor: '#ffebee',
                    borderRadius: 2,
                    border: '1px solid #ffcdd2',
                    borderLeft: '4px solid #f44336'
                  }}>
                    <Typography variant="subtitle1" sx={{
                      fontWeight: 700,
                      color: '#c62828',
                      mb: 1,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 0.5
                    }}>
                      ❌ Cancellation Reason:
                    </Typography>
                    <Typography variant="body2" sx={{
                      color: '#d32f2f',
                      fontStyle: 'italic',
                      lineHeight: 1.5,
                      p: 1,
                      bgcolor: 'rgba(255,255,255,0.5)',
                      borderRadius: 1
                    }}>
                      "{selectedDish.cancellationReason}"
                    </Typography>
                  </Box>
                )}

                <Divider sx={{ my: 2 }} />

                <Typography variant="h6" sx={{
                  color: 'primary.main',
                  fontWeight: 800,
                  mb: 2
                }}>
                  Order Items
                </Typography>

                <Box sx={{ mb: 3 }}>
                  {selectedDish.orderItems?.map((orderItem, index) => (
                    <Box key={index} sx={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      py: 1,
                      borderBottom: index !== selectedDish.orderItems.length - 1 ? '1px solid rgba(0,0,0,0.1)' : 'none'
                    }}>
                      <Box>
                        <Typography variant="body1" sx={{ color: '#222', fontWeight: 600 }}>
                          {orderItem.dishId?.DishName?.toUpperCase() || 'Unknown Dish'}
                        </Typography>
                        <Typography variant="body2" sx={{ color: '#666' }}>
                          Quantity: {orderItem.quantity}
                        </Typography>
                      </Box>
                      <Typography variant="body1" sx={{ color: '#1976d2', fontWeight: 700 }}>
                        ₹{Number(orderItem.quantity * (orderItem.price || orderItem.dishId?.DishPrice || 0)).toFixed(2)}
                      </Typography>
                    </Box>
                  ))}
                </Box>

                {/* Bill breakdown */}
                <Box sx={{ mb: 2 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                    <Typography variant="body2" sx={{ color: '#888' }}>Subtotal:</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>₹{Number(selectedDish.subtotal || selectedDish.charges?.subtotal || 0).toFixed(2)}</Typography>
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                    <Typography variant="body2" sx={{ color: '#888' }}>Packaging Charges:</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>₹{Number(selectedDish.packagingCharges ?? selectedDish.charges?.packagingCharge ?? 0).toFixed(2)}</Typography>
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                    <Typography variant="body2" sx={{ color: '#888' }}>Delivery Charges:</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>₹{Number(selectedDish.deliveryCharges ?? selectedDish.charges?.deliveryCharge ?? 0).toFixed(2)}</Typography>
                  </Box>
                  {/* GST (Taxes) - show only if > 0 */}
                  {((selectedDish.charges?.gstAmount ?? selectedDish.gstAmount ?? 0) > 0) && (
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                      <Typography variant="body2" sx={{ color: '#888' }}>GST:</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 700 }}>₹{Number(selectedDish.charges?.gstAmount ?? selectedDish.gstAmount ?? 0).toFixed(2)}</Typography>
                    </Box>
                  )}
                  {selectedDish.appliedCoupon && (
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                      <Typography variant="body2" sx={{ color: '#43a047' }}>Discount ({selectedDish.appliedCoupon.code}):</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 700, color: '#43a047' }}>-₹{Number(selectedDish.appliedCoupon.discount || 0).toFixed(2)}</Typography>
                    </Box>
                  )}
                  <Divider sx={{ my: 1 }} />
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography variant="h6" sx={{ fontWeight: 900, color: '#222' }}>Total</Typography>
                    <Typography variant="h6" sx={{ fontWeight: 900, color: '#222' }}>
                      ₹{Number(selectedDish.totalAmount || selectedDish.orderAmount || selectedDish.OrderAmount || 0).toFixed(2)}
                    </Typography>
                  </Box>
                </Box>

                <Box sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  bgcolor: 'rgba(25,118,210,0.05)',
                  p: 2,
                  borderRadius: 2
                }}>
                  <Typography variant="h6" sx={{ color: '#222', fontWeight: 700 }}>
                    Total Amount
                  </Typography>
                  <Typography variant="h5" sx={{
                    color: '#1976d2',
                    fontWeight: 900
                  }}>
                    ₹{Number(selectedDish?.totalAmount || selectedDish?.orderAmount || selectedDish?.OrderAmount || 0).toFixed(2)}
                  </Typography>
                </Box>
              </Box>
            ) : (
              <Typography variant="body1" color="error">
                No order selected.
              </Typography>
            )}
          </DialogContent>
          <DialogActions sx={{ p: 2, pt: 0 }}>
            <Button
              onClick={() => handleViewReceipt(selectedDish)}
              variant="outlined"
              startIcon={<ReceiptIcon />}
              sx={{
                borderRadius: 8,
                fontWeight: 700,
                px: 4,
                borderColor: '#1976d2',
                color: '#1976d2',
                '&:hover': {
                  borderColor: '#1565c0',
                  color: '#1565c0',
                  bgcolor: 'rgba(25, 118, 210, 0.04)'
                }
              }}
            >
              View Receipt
            </Button>

            {/* Review Button for delivered orders */}
            {selectedDish?.OrderStatus?.toLowerCase() === 'delivered' &&
              !hasOrderBeenReviewed(selectedDish._id) &&
              isWithinRatingWindow(selectedDish.OrderDate, selectedDish.OrderStatus) && (
                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.5 }}>
                  <Button
                    variant="contained"
                    startIcon={<StarIcon />}
                    onClick={() => {
                      closedialogbox();
                      handleOpenReview(selectedDish);
                    }}
                    sx={{
                      borderRadius: 8,
                      fontWeight: 700,
                      px: 3,
                      fontSize: 15,
                      bgcolor: isRatingWindowExpiring(selectedDish.OrderDate) ? '#d32f2f' : '#ff9800',
                      '&:hover': {
                        bgcolor: isRatingWindowExpiring(selectedDish.OrderDate) ? '#b71c1c' : '#f57c00'
                      }
                    }}
                  >
                    Rate Order
                  </Button>
                  <Typography variant="caption" sx={{
                    color: isRatingWindowExpiring(selectedDish.OrderDate) ? '#d32f2f' : '#ff6f00',
                    fontWeight: 600,
                    fontSize: 11
                  }}>
                    {getRemainingRatingTime(selectedDish.OrderDate)}
                  </Typography>
                </Box>
              )}

            {/* Show "Rating Expired" for delivered orders outside 24-hour window */}
            {selectedDish?.OrderStatus?.toLowerCase() === 'delivered' &&
              !hasOrderBeenReviewed(selectedDish._id) &&
              !isWithinRatingWindow(selectedDish.OrderDate, selectedDish.OrderStatus) && (
                <Chip
                  label="Rating Expired"
                  color="default"
                  variant="outlined"
                  sx={{
                    borderRadius: 8,
                    fontWeight: 700,
                    px: 2,
                    fontSize: 15,
                    opacity: 0.6
                  }}
                />
              )}

            {/* Show review details for delivered orders that have been reviewed */}
            {selectedDish?.OrderStatus?.toLowerCase() === 'delivered' && hasOrderBeenReviewed(selectedDish._id) && (
              <Box sx={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                gap: 1,
                p: 1.5,
                bgcolor: '#e8f5e8',
                borderRadius: 2,
                border: '1px solid #4caf50',
                minWidth: 140
              }}>
                <Box sx={{ display: 'flex', alignItems: 'center', flexDirection: 'column', gap: 1 }}>
                  <Chip
                    label="Review Submitted"
                    color="success"
                    variant="filled"
                    size="small"
                    icon={<CheckCircleIcon />}
                    sx={{
                      borderRadius: 6,
                      fontWeight: 700,
                      fontSize: 12,
                      bgcolor: '#4caf50'
                    }}
                  />
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    {[...Array(5)].map((_, index) => (
                      <StarIcon
                        key={index}
                        sx={{
                          fontSize: 16,
                          color: index < getOrderReview(selectedDish._id)?.Rating ? '#ffc107' : '#e0e0e0'
                        }}
                      />
                    ))}
                  </Box>
                </Box>
                <Typography variant="body2" sx={{
                  color: '#2e7d32',
                  fontStyle: 'italic',
                  fontSize: 13,
                  lineHeight: 1.4,
                  maxWidth: 250,
                  wordWrap: 'break-word',
                  fontWeight: 500
                }}>
                  "{getOrderReview(selectedDish._id)?.Comment || 'No review text'}"
                </Typography>
                <Typography variant="caption" sx={{
                  color: '#4caf50',
                  fontSize: 11,
                  fontWeight: 600
                }}>
                  ✓ Reviewed on {new Date(getOrderReview(selectedDish._id)?.createdAt || new Date()).toLocaleDateString()}
                </Typography>
              </Box>
            )}

            <Button
              onClick={closedialogbox}
              variant="contained"
              sx={{
                borderRadius: 8,
                fontWeight: 700,
                px: 4,
                bgcolor: selectedDish ? getStatusColor(selectedDish.OrderStatus) : 'primary.main',
                '&:hover': {
                  bgcolor: selectedDish ? getStatusColor(selectedDish.OrderStatus) : 'primary.main',
                  filter: 'brightness(1.1)'
                }
              }}
            >
              Close
            </Button>
          </DialogActions>
        </Dialog>
      </Box>

      {/* Review Form Dialog */}
      <ReviewForm
        open={reviewDialogOpen}
        onClose={handleCloseReview}
        order={selectedOrderForReview}
        onReviewSubmitted={handleReviewSubmitted}
      />
    </Box>
  );
};

export default Orders;
