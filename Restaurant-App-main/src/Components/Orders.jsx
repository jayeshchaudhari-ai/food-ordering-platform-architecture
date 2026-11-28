import { Box, Button, Card, CardActions, CardContent, Grid2, Typography, Menu, MenuItem, Alert, Dialog, DialogTitle, DialogContent, DialogContentText, DialogActions, Chip, Avatar, Divider, Stack, IconButton, Tooltip, Paper, RadioGroup, FormControlLabel, Radio, Accordion, AccordionSummary, AccordionDetails } from '@mui/material'
import React, { useEffect, useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import LocalShippingIcon from '@mui/icons-material/LocalShipping'
import PrintIcon from '@mui/icons-material/Print'
import SupportAgentIcon from '@mui/icons-material/SupportAgent'
import CallIcon from '@mui/icons-material/Call'
import AccessTimeIcon from '@mui/icons-material/AccessTime'
import PersonIcon from '@mui/icons-material/Person'
import LocationOnIcon from '@mui/icons-material/LocationOn'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import ReceiptIcon from '@mui/icons-material/Receipt'
import DiscountIcon from '@mui/icons-material/Discount'
import LocalTaxiIcon from '@mui/icons-material/LocalTaxi'
import PriorityHighIcon from '@mui/icons-material/PriorityHigh'
import VolumeUpIcon from '@mui/icons-material/VolumeUp'
import VolumeOffIcon from '@mui/icons-material/VolumeOff'
import axios from 'axios'
import { API_BASE_URL } from '../config'
import Switch from '@mui/material/Switch'
import api from '../utils/axiosConfig'
import { useNotification } from '../context/NotificationContext'


const Orders = () => {
  const [AllOrder, setAllOrder] = useState([])
  const [filteredOrders, setFilteredOrders] = useState([])
  const [orderStatus, setOrderStatus] = useState('placed')
  const [anchorEl, setAnchorEl] = useState(null)
  const [selectedOrder, setSelectedOrder] = useState(null)
  const Navigate = useNavigate()
  const [selectedDish, setselectedDish] = useState()
  const audioRef = useRef(null)
  const newOrderAudioRef = useRef(null)
  const [opendialog, setopendialog] = useState(false)
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false)
  const [cancelOrder, setCancelOrder] = useState(null)
  const [cancelReason, setCancelReason] = useState('')
  const [lastPlacedCount, setLastPlacedCount] = useState(0)
  const lastPlacedOrderIds = useRef([]);
  const [timers, setTimers] = useState({})
  const [isSoundMuted, setIsSoundMuted] = useState(false)
  const [hasUserInteracted, setHasUserInteracted] = useState(false)
  const [restaurantOpen, setRestaurantOpen] = useState(true)
  const [toggleLoading, setToggleLoading] = useState(false)
  const { showNotification } = useNotification ? useNotification() : { showNotification: () => { } }

  // --- Start Direct Assign State ---
  const [assignAnchorEl, setAssignAnchorEl] = useState(null);
  const [assignOrderId, setAssignOrderId] = useState(null);
  const [onlineRiders, setOnlineRiders] = useState([]);
  const [loadingRiders, setLoadingRiders] = useState(false);

  const handleOpenAssignMenu = async (event, orderId) => {
    setAssignAnchorEl(event.currentTarget);
    setAssignOrderId(orderId);
    setLoadingRiders(true);
    
    try {
      const response = await api.get('/admin/riders');
      const riders = response.data.riders || response.data || [];
      const available = riders.filter(r => r.riderStatus === 'online');
      setOnlineRiders(available);
    } catch (error) {
      console.error('Error fetching online riders:', error);
      if (showNotification) showNotification('Error fetching online riders', 'error');
    } finally {
      setLoadingRiders(false);
    }
  };

  const handleCloseAssignMenu = () => {
    setAssignAnchorEl(null);
    setAssignOrderId(null);
  };

  const handleDirectAssign = async (riderId) => {
    if (!assignOrderId) return;
    
    try {
      const response = await api.post(
        `${API_BASE_URL}/assign/${assignOrderId}`,
        { riderId },
        { headers: { 'Content-Type': 'application/json' } }
      );
      
      if (response.data.success) {
        if (showNotification) showNotification('Rider assigned successfully', 'success');
        fetchOrders(orderStatus);
      } else {
        if (showNotification) showNotification(response.data.message || 'Failed to assign rider', 'error');
      }
    } catch (error) {
      console.error('Error assigning rider:', error);
      if (showNotification) showNotification(error.response?.data?.message || 'Error assigning rider', 'error');
    }
    handleCloseAssignMenu();
  };
  // --- End Direct Assign State ---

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

  // ===== TIMER CONFIGURATION =====
  // These values can be easily adjusted based on restaurant requirements
  const ACCEPTANCE_TIMEOUT = 1 * 60 * 1000;
  const AVERAGE_PREP_TIME_PER_ITEM = 5 * 60 * 1000;
  const MIN_PREP_TIME = 8 * 60 * 1000;


  const statusTabs = [
    { label: 'New', value: 'placed', color: 'warning' },
    { label: 'Preparing', value: 'preparing', color: 'primary' },
    { label: 'Ready', value: 'ready', color: 'success' },
    { label: 'Dispatch', value: 'dispatch', color: 'secondary' },
    { label: 'Delivered', value: 'delivered', color: 'success' },
    { label: 'Cancelled', value: 'cancelled', color: 'error' },
  ];

  const cancelReasons = [
    'Customer requested',
    'Out of stock',
    'Restaurant closed',
    'Payment issue',
    'Address unreachable',
    'Other',
  ];

  // Helper function to calculate preparation time based on order items
  const calculatePrepTime = (order) => {
    const itemCount = order.orderItems?.length || 0;
    const totalPrepTime = Math.max(MIN_PREP_TIME, itemCount * AVERAGE_PREP_TIME_PER_ITEM);
    return totalPrepTime;
  };

  // Helper function to format time remaining
  const formatTimeRemaining = (timeRemaining) => {
    if (timeRemaining <= 0) {
      const absTime = Math.abs(timeRemaining);
      const minutes = Math.floor(absTime / 60000);
      const seconds = Math.floor((absTime % 60000) / 1000);
      return `-${minutes}:${seconds.toString().padStart(2, '0')}`;
    }

    const minutes = Math.floor(timeRemaining / 60000);
    const seconds = Math.floor((timeRemaining % 60000) / 1000);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  // Helper function to get timer state for an order
  const getTimerState = (order) => {
    const orderId = order._id;
    const orderTime = new Date(order.orderDate || order.OrderDate || order.createdAt).getTime();
    const currentTime = Date.now();

    if (order.OrderStatus === 'placed') {
      // Acceptance timer
      const timeElapsed = currentTime - orderTime;
      const timeRemaining = ACCEPTANCE_TIMEOUT - timeElapsed;
      const isOverdue = timeRemaining <= 0;

      return {
        timeRemaining,
        isOverdue,
        type: 'acceptance'
      };
    } else if (order.OrderStatus === 'preparing') {
      // Preparation timer
      const acceptedTime = order.acceptedAt ? new Date(order.acceptedAt).getTime() : orderTime;
      const timeElapsed = currentTime - acceptedTime;
      const prepTime = calculatePrepTime(order);
      const timeRemaining = prepTime - timeElapsed;
      const isOverdue = timeRemaining <= 0;

      return {
        timeRemaining,
        isOverdue,
        type: 'preparation',
        prepTime
      };
    }

    return null;
  };

  // Timer effect
  useEffect(() => {
    const timerInterval = setInterval(() => {
      const newTimers = {};
      let hasOverdueOrders = false;

      AllOrder.forEach(order => {
        const timerState = getTimerState(order);
        if (timerState) {
          newTimers[order._id] = timerState;
          if (timerState.isOverdue) {
            hasOverdueOrders = true;
          }
        }
      });

      setTimers(newTimers);

      // Ensure continuous sound is playing for any placed orders (not just overdue)
      const hasPlacedOrders = AllOrder.some(order => order.OrderStatus?.toLowerCase() === 'placed');

      if (hasPlacedOrders && audioRef.current && !isSoundMuted && hasUserInteracted) {
        // Check if audio is already playing
        if (audioRef.current.paused) {
          audioRef.current.loop = true;
          audioRef.current.play().catch((error) => {
            console.error('Failed to play audio:', error);
            // Try fallback beep sound
            createBeepSound();
            // Try to reload the audio
            audioRef.current.load();
          });
        }
      } else if (!hasPlacedOrders && audioRef.current) {
        // Stop sound only when there are no placed orders
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
        audioRef.current.loop = false;
      }
    }, 1000);

    return () => clearInterval(timerInterval);
  }, [AllOrder, isSoundMuted]);

  // Track user interaction for autoplay policy
  useEffect(() => {
    const handleUserInteraction = () => {
      setHasUserInteracted(true);
      // Remove event listeners after first interaction
      document.removeEventListener('click', handleUserInteraction);
      document.removeEventListener('keydown', handleUserInteraction);
      document.removeEventListener('touchstart', handleUserInteraction);
    };

    document.addEventListener('click', handleUserInteraction);
    document.addEventListener('keydown', handleUserInteraction);
    document.addEventListener('touchstart', handleUserInteraction);

    return () => {
      document.removeEventListener('click', handleUserInteraction);
      document.removeEventListener('keydown', handleUserInteraction);
      document.removeEventListener('touchstart', handleUserInteraction);
    };
  }, []);

  // Fetch restaurant open/close status on mount
  useEffect(() => {
    const fetchRestaurantStatus = async () => {
      try {
        const res = await api.get('/restaurant-settings/status')
        if (typeof res.data?.data?.available === 'boolean') {
          setRestaurantOpen(res.data.data.available)
        } else if (typeof res.data?.data?.isOpen === 'boolean') {
          setRestaurantOpen(res.data.data.isOpen)
        }
      } catch (e) {
        setRestaurantOpen(true)
      }
    }
    fetchRestaurantStatus()
  }, [])

  // Handler for toggle
  const handleRestaurantToggle = async () => {
    setToggleLoading(true)
    try {
      const newStatus = !restaurantOpen
      const res = await api.patch('/restaurant-settings/status', { isOpen: newStatus })
      setRestaurantOpen(newStatus)
      if (showNotification) showNotification(`Restaurant is now ${newStatus ? 'OPEN' : 'CLOSED'}`, 'success')
    } catch (e) {
      alert('Failed to update restaurant status!')
      if (showNotification) showNotification('Failed to update restaurant status!', 'error')
    }
    setToggleLoading(false)
  }

  let opendialogbox = () => {
    setopendialog(true)
  }
  let closedialogbox = () => {
    setopendialog(false)
  }

  // Helper to check if a date is today
  const isToday = (date) => {
    const d = new Date(date);
    const now = new Date();
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
  };

  const fetchOrders = async (status, isPolling = false) => {
    try {
      const result = await api.get(`${API_BASE_URL}/orders?date=today`);

      // Ensure we have an array of orders
      const orders = Array.isArray(result.data) ? result.data : [];

      // Only keep today's orders - check both orderDate and OrderDate fields
      const todaysOrders = orders.filter(order =>
        isToday(order.orderDate || order.OrderDate || order.createdAt)
      );

      // Only trigger alarm/notification for truly new 'placed' order IDs
      const placedOrders = todaysOrders.filter(o => o.OrderStatus?.toLowerCase() === 'placed');
      const currentPlacedIds = placedOrders.map(o => o._id).sort();

      if (isPolling) {
        const newIds = currentPlacedIds.filter(id => !lastPlacedOrderIds.current.includes(id));
        if (newIds.length > 0) {
          // console.log('New orders detected:', newIds);
          // Start continuous sound for new placed orders
          if (audioRef.current && !isSoundMuted && hasUserInteracted) {
            console.log('Attempting to play audio for new orders');
            audioRef.current.loop = true;
            audioRef.current.play().catch((error) => {
              console.error('Failed to play audio for new orders:', error);
              // Try fallback beep sound
              createBeepSound();
              // Try to reload the audio
              audioRef.current.load();
            });
          } else {
            // console.log('Audio not available, sound is muted, or user has not interacted yet');
          }
          if (window.Notification && Notification.permission === 'granted') {
            new Notification('New Order Received', {
              body: `You have a new order. Total placed orders: ${currentPlacedIds.length}`,
              icon: '/src/assets/icons/order-icon.png',
            });
          }
        }
        lastPlacedOrderIds.current = currentPlacedIds;
      } else {
        lastPlacedOrderIds.current = currentPlacedIds;
      }

      setAllOrder(todaysOrders);
      if (status) {
        setFilteredOrders(todaysOrders.filter(order => order.OrderStatus?.toLowerCase() === status.toLowerCase()) || []);
      } else {
        setFilteredOrders(todaysOrders);
      }
    } catch (error) {
      console.error("Error fetching orders:", error);
      // Set empty arrays on error
      setAllOrder([]);
      setFilteredOrders([]);
    }
  };

  useEffect(() => {
    fetchOrders(orderStatus)
    // Polling for real-time updates every 5 seconds
    const interval = setInterval(() => {
      fetchOrders(orderStatus, true)
    }, 5000)
    // Request notification permission
    if (window.Notification && Notification.permission !== 'granted') {
      Notification.requestPermission()
    }
    return () => clearInterval(interval)
  }, [orderStatus])

  const handleStatusChange = (status) => {
    setOrderStatus(status)
  }

  const handleMenuClick = (event, order) => {
    setAnchorEl(event.currentTarget)
    setSelectedOrder(order)
  }

  const handleMenuClose = () => {
    setAnchorEl(null)
    setSelectedOrder(null)
  }

  const handleCancelClick = (order) => {
    setCancelOrder(order)
    setCancelReason('')
    setCancelDialogOpen(true)
  }

  const handleCancelConfirm = async () => {
    if (!cancelReason) return
    await handleUpdateStatus(cancelOrder, 'cancelled', cancelReason)
    setCancelDialogOpen(false)
    setCancelOrder(null)
    setCancelReason('')
  }

  const handleCancelClose = () => {
    setCancelDialogOpen(false)
    setCancelOrder(null)
    setCancelReason('')
  }

  const handleUpdateStatus = async (order, status, reason) => {
    if (order) {
      try {
        // console.log("Updating order:", order._id, "to status:", status, "reason:", reason);

        // Prepare update data
        const updateData = { status };

        // Add cancellation reason if order is being cancelled
        if (status === 'cancelled' && reason) {
          updateData.cancellationReason = reason;
        }

        const response = await api.put(
          `${API_BASE_URL}/updatestatus/${order._id}`,
          updateData,
          {
            headers: {
              'Content-Type': 'application/json'
            }
          }
        );

        if (response.data) {
          // console.log("Update successful:", response.data);

          // Update local state with the response data (which includes all timestamps)
          setAllOrder(prevOrders =>
            prevOrders.map(o =>
              o._id === order._id ? {
                ...o,
                ...response.data // This includes all updated fields including timestamps
              } : o
            )
          );

          // Update filtered orders
          setFilteredOrders(prevOrders =>
            prevOrders.map(o =>
              o._id === order._id ? {
                ...o,
                ...response.data // This includes all updated fields including timestamps
              } : o
            ).filter(o => o.OrderStatus.toLowerCase() === orderStatus.toLowerCase())
          );

          // Stop sound if order was accepted (moved from placed to preparing)
          if (status === 'preparing' && order.OrderStatus === 'placed') {
            // Check if there are any remaining placed orders
            const remainingPlacedOrders = AllOrder.filter(o =>
              o._id !== order._id && o.OrderStatus?.toLowerCase() === 'placed'
            );

            // Only stop sound if no more placed orders remain
            if (remainingPlacedOrders.length === 0) {
              if (audioRef.current) {
                audioRef.current.pause();
                audioRef.current.currentTime = 0;
                audioRef.current.loop = false;
              }
            }
          }

          // Refetch orders to ensure consistency
          await fetchOrders(orderStatus);
        }
      } catch (error) {
        console.error("Error updating order status:", error);
        alert("Failed to update order status. Please try again.");
      }
    }
  };

  // Manually notify riders about an order
  const handleNotifyRiders = async (order) => {
    try {
      // console.log("Manually notifying riders for order:", order._id);

      const response = await api.post(
        `${API_BASE_URL}/notify-riders/${order._id}`,
        {},
        {
          headers: {
            'Content-Type': 'application/json'
          }
        }
      );

      if (response.data.success) {
        if (showNotification) {
          showNotification(
            `Notification sent to ${response.data.ridersNotified} online riders!`,
            'success'
          );
        } else {
          alert(`Notification sent to ${response.data.ridersNotified} online riders!`);
        }
      }
    } catch (error) {
      console.error("Error notifying riders:", error);
      if (showNotification) {
        showNotification('Failed to notify riders. Please try again.', 'error');
      } else {
        alert("Failed to notify riders. Please try again.");
      }
    }
  };

  // Unassign order from rider (for reassignment)
  const handleUnassignOrder = async (order) => {
    const reason = prompt("Enter reason for unassigning this order (e.g., 'Rider delayed', 'Reassignment needed'):");

    if (!reason) {
      return; // User cancelled
    }

    try {
      console.log("Unassigning order:", order._id, "Reason:", reason);

      const response = await api.post(
        `${API_BASE_URL}/unassign/${order._id}`,
        { reason },
        {
          headers: {
            'Content-Type': 'application/json'
          }
        }
      );

      if (response.data.success) {
        if (showNotification) {
          showNotification('Order unassigned and notifications sent to riders!', 'success');
        } else {
          alert('Order unassigned and notifications sent to riders!');
        }

        // Refresh orders
        await fetchOrders(orderStatus);
      }
    } catch (error) {
      console.error("Error unassigning order:", error);
      if (showNotification) {
        showNotification('Failed to unassign order. Please try again.', 'error');
      } else {
        alert("Failed to unassign order. Please try again.");
      }
    }
  };

  // Print KOT (Kitchen Order Ticket) functionality
  const printKOT = (order) => {
    const printWindow = window.open('', '_blank', 'width=800,height=600');

    const kotContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>KOT - Order ${order._id ? `ORD${order._id.slice(-5).toUpperCase()}` : 'Unknown'}</title>
        <style>
          body {
            font-family: 'Courier New', monospace;
            margin: 0;
            padding: 20px;
            background: white;
            color: black;
          }
          .kot-header {
            text-align: center;
            border-bottom: 2px solid #000;
            padding-bottom: 10px;
            margin-bottom: 20px;
          }
          .restaurant-name {
            font-size: 24px;
            font-weight: bold;
            margin-bottom: 5px;
          }
          .kot-title {
            font-size: 18px;
            font-weight: bold;
            margin-bottom: 5px;
          }
          .order-info {
            margin-bottom: 20px;
          }
          .order-row {
            display: flex;
            justify-content: space-between;
            margin-bottom: 5px;
          }
          .customer-info {
            margin-bottom: 20px;
            padding: 10px;
            border: 1px solid #000;
            background: #f9f9f9;
          }
          .delivery-address {
            margin-bottom: 20px;
            padding: 10px;
            border: 1px solid #1976d2;
            background: #e3f2fd;
            border-left: 4px solid #1976d2;
          }
          .delivery-address h4 {
            margin: 0 0 10px 0;
            color: #1976d2;
            font-size: 14px;
          }
          .items-section {
            margin-bottom: 20px;
            border: 1px solid #000;
            padding: 15px;
          }
          .items-section h3 {
            margin: 0 0 15px 0;
            text-align: center;
            border-bottom: 2px solid #000;
            padding-bottom: 10px;
          }
          .item-row {
            margin-bottom: 10px;
            padding: 8px 0;
            border-bottom: 1px solid #ddd;
          }
          .item-name {
            font-weight: bold;
            font-size: 16px;
            text-transform: uppercase;
            margin-bottom: 5px;
          }
          .variant-addon-item {
            padding-left: 20px;
            font-size: 12px;
            color: #666;
            margin: 2px 0;
          }
          .special-instructions {
            margin-bottom: 20px;
            padding: 10px;
            border: 2px solid #ff6b35;
            background: #fff3e0;
          }
          .special-instructions h4 {
            margin: 0 0 10px 0;
            color: #e65100;
          }
          .total-section {
            border-top: 2px solid #000;
            padding-top: 10px;
            margin-top: 20px;
          }
          .footer {
            text-align: center;
            margin-top: 30px;
            font-size: 12px;
            border-top: 1px solid #000;
            padding-top: 10px;
          }
          .timestamp {
            font-size: 12px;
            color: #666;
            margin-bottom: 10px;
          }
          @media print {
            body { margin: 0; }
            .no-print { display: none; }
          }
        </style>
      </head>
      <body>
        <div class="kot-header">
          <div class="restaurant-name">NEW REGAL PALACE</div>
          <div class="kot-title">KITCHEN ORDER TICKET (KOT)</div>
          <div class="timestamp">Printed on: ${new Date().toLocaleString()}</div>
        </div>

        <div class="order-info">
          <div class="order-row">
            <strong>Order No: ${order._id ? `ORD${order._id.slice(-5).toUpperCase()}` : 'Unknown'} </strong>
          </div>
          <div class="order-row">
            <strong>Date: ${new Date(order?.orderDate || order?.OrderDate || order?.createdAt).toLocaleString()}</strong> 
          </div>
          <div class="order-row">
            <strong>Payment: ${order?.paymentMethod || 'Cash'}</strong> 
          </div>
        </div>

        <div class="customer-info">
          <div class="order-row">
            <strong>Customer: ${order.customerId?.CustomerName || 'Unknown'}</strong> 
          </div>
          <div class="order-row">
            <strong>Mobile: ${order.customerId?.CustomerMob || 'N/A'}</strong> 
          </div>
       
        </div>



        <div class="items-section">
          <h3>ORDER ITEMS</h3>
          ${order.orderItems?.map(item => {
      let itemContent = `
              <div class="item-row">
                <div class="item-name">${item.dishId?.DishName?.toUpperCase() || 'UNKNOWN DISH'} x ${item.quantity}</div>
            `;

      // Add variants if present
      if (item.selectedVariants && item.selectedVariants.length > 0) {
        item.selectedVariants.forEach(variant => {
          itemContent += `
                  <div class="variant-addon-item">• ${variant.name}</div>
                `;
        });
      }

      // Add addons if present
      if (item.selectedAddons && item.selectedAddons.length > 0) {
        item.selectedAddons.forEach(addon => {
          itemContent += `
                  <div class="variant-addon-item">• ${addon.name}</div>
                `;
        });
      }

      itemContent += `</div>`;
      return itemContent;
    }).join('') || '<div class="item-row">No items</div>'}
        </div>

        ${order.specialInstructions ? `
          <div class="special-instructions">
            <h4>📝 SPECIAL INSTRUCTIONS:</h4>
            <p><strong>"${order.specialInstructions}"</strong></p>
          </div>
        ` : ''}

        <div class="footer">
          <p><strong>Thank you for your order!</strong></p>
          <p>Please prepare with care and attention to special instructions.</p>
          <p>KOT Generated by Admin Panel</p>
        </div>

        <div class="no-print" style="text-align: center; margin-top: 20px;">
          <button onclick="window.print()" style="padding: 10px 20px; font-size: 16px; background: #1976d2; color: white; border: none; border-radius: 5px; cursor: pointer;">
            Print KOT
          </button>
          <button onclick="window.close()" style="padding: 10px 20px; font-size: 16px; background: #666; color: white; border: none; border-radius: 5px; cursor: pointer; margin-left: 10px;">
            Close
          </button>
        </div>
      </body>
      </html>
    `;

    printWindow.document.write(kotContent);
    printWindow.document.close();
    printWindow.focus();
  };

  // Helper function to calculate GST for orders that don't have it stored
  const calculateGSTForOrder = (order) => {
    // Calculate order subtotal
    const orderSubtotal = order.orderItems?.reduce((sum, item) =>
      sum + (item.quantity * (item.price || item.dishId?.DishPrice || 0)), 0
    ) || 0;

    // Default GST rate is 5% (can be configured in charges)
    const gstRate = 5; // This should ideally come from charges configuration
    const gstAmount = (orderSubtotal * gstRate) / 100;

    return Math.round(gstAmount * 100) / 100;
  };

  // Helper function to get GST amount from order
  const getGSTAmount = (order) => {
    // First try to get from charges object
    if (order.charges?.gstAmount > 0) return order.charges.gstAmount;
    if (order.charges?.gst > 0) return order.charges.gst;

    // Then try direct fields
    if (order.gstAmount > 0) return order.gstAmount;
    if (order.gst > 0) return order.gst;

    // If no GST stored, calculate it
    return calculateGSTForOrder(order);
  };

  // Helper function to get timestamp for a specific status
  const getStatusTimestamp = (order, status) => {
    // First try to get from statusTimestamps object
    if (order.statusTimestamps?.[status]) {
      return new Date(order.statusTimestamps[status]);
    }

    // Fallback to individual timestamp fields
    switch (status) {
      case 'placed':
        return new Date(order.orderDate || order.OrderDate || order.createdAt);
      case 'preparing':
        return order.acceptedAt ? new Date(order.acceptedAt) : null;
      case 'ready':
        return order.readyAt ? new Date(order.readyAt) : null;
      case 'dispatch':
        return order.pickedUpAt ? new Date(order.pickedUpAt) : null;
      case 'delivered':
        return order.deliveredAt ? new Date(order.deliveredAt) : null;
      case 'cancelled':
        return order.cancelledAt ? new Date(order.cancelledAt) : null;
      default:
        return null;
    }
  };

  return (
    <>
      <audio
        ref={audioRef}
        src="/videoplayback.m4a"
        preload="auto"
        muted={isSoundMuted}
        onError={(e) => console.error('Audio loading error:', e)}
      // onCanPlayThrough={() => console.log('Audio loaded successfully')}
      />
      <audio
        ref={newOrderAudioRef}
        src="/videoplayback.m4a"
        preload="auto"
        muted={isSoundMuted}
        onError={(e) => console.error('New order audio loading error:', e)}
        onCanPlayThrough={() => console.log('New order audio loaded successfully')}
      />
      <style>
        {`
          @keyframes pulse {
            0% { opacity: 1; }
            50% { opacity: 0.7; }
            100% { opacity: 1; }
          }
          
          @keyframes blink {
            0%, 50% { opacity: 1; }
            51%, 100% { opacity: 0.3; }
          }
          
          .overdue-timer {
            animation: blink 1s infinite;
          }
        `}
      </style>
      <Box sx={{ mt: { xs: 2, sm: 3 }, mb: 2, display: 'flex', flexWrap: 'wrap', gap: 1, justifyContent: 'space-between', alignItems: 'center' }}>
        {/* LEFT: Status Tabs and Buttons */}
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>
          {statusTabs.map(tab => {
            // Only show Placed, Delivered, Cancelled if there is at least one order in that status
            const isSpecialTab = ['delivered', 'cancelled'].includes(tab.value);
            const orderCount = AllOrder.filter(o => o.OrderStatus?.toLowerCase() === tab.value).length;
            if (isSpecialTab && orderCount === 0) return null;
            // Always show other tabs
            return (
              <Button
                key={tab.value}
                color={tab.color}
                variant={orderStatus === tab.value ? 'contained' : 'outlined'}
                onClick={() => handleStatusChange(tab.value)}
                sx={{ fontWeight: 700, borderRadius: 2, px: 2, minWidth: 100 }}
              >
                {tab.label}
                <Chip
                  label={orderCount}
                  size="small"
                  sx={{ ml: 1, fontWeight: 700, bgcolor: orderStatus === tab.value ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.07)' }}
                />
              </Button>
            );
          })}

          {/* Sound Control Button */}
          <Tooltip title={
            !hasUserInteracted ? "Click anywhere to enable sound notifications" :
              isSoundMuted ? "Unmute Sound" : "Mute Sound"
          }>
            <IconButton
              onClick={() => setIsSoundMuted(!isSoundMuted)}
              sx={{
                ml: 1,
                bgcolor: !hasUserInteracted ? '#ff9800' : (isSoundMuted ? '#f44336' : '#4caf50'),
                color: 'white',
                '&:hover': {
                  bgcolor: !hasUserInteracted ? '#f57c00' : (isSoundMuted ? '#d32f2f' : '#388e3c')
                }
              }}
            >
              {!hasUserInteracted ? <VolumeUpIcon /> : (isSoundMuted ? <VolumeOffIcon /> : <VolumeUpIcon />)}
            </IconButton>
          </Tooltip>
        </Box>
        {/* RIGHT: Restaurant ON/OFF Toggle */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
            Restaurant {restaurantOpen ? 'Open' : 'Closed'}
          </Typography>
          <Switch
            checked={restaurantOpen}
            onChange={handleRestaurantToggle}
            color="success"
            disabled={toggleLoading}
            inputProps={{ 'aria-label': 'restaurant open toggle' }}
          />
        </Box>
      </Box>

      {/* Priority Alert Section */}
      {(() => {
        const overdueOrders = AllOrder.filter(order => {
          const timerState = timers[order._id];
          return timerState?.isOverdue || false;
        });

        const placedOrders = AllOrder.filter(order => order.OrderStatus?.toLowerCase() === 'placed');

        if (overdueOrders.length > 0 || placedOrders.length > 0) {
          const isOverdue = overdueOrders.length > 0;
          const orderCount = isOverdue ? overdueOrders.length : placedOrders.length;
          const orderText = isOverdue ? 'Overdue Order' : 'Placed Order';

          return (
            <Box sx={{
              mb: 2,
              p: 2,
              bgcolor: isOverdue ? '#ffebee' : '#fff3e0',
              borderRadius: 2,
              border: `2px solid ${isOverdue ? '#f44336' : '#ff9800'}`,
              display: 'flex',
              alignItems: 'center',
              gap: 2,
              animation: isOverdue ? 'pulse 2s infinite' : 'none'
            }}>
              <PriorityHighIcon sx={{
                color: isOverdue ? '#f44336' : '#ff9800',
                fontSize: 32
              }} />
              <Box sx={{ flex: 1 }}>
                <Typography variant="h6" sx={{
                  fontWeight: 700,
                  color: isOverdue ? '#f44336' : '#ff9800'
                }}>
                  {isOverdue
                    ? `⚠️ PRIORITY ALERT: ${orderCount} ${orderText}${orderCount > 1 ? 's' : ''}`
                    : `🔔 ATTENTION: ${orderCount} ${orderText}${orderCount > 1 ? 's' : ''} Awaiting Acceptance`
                  }
                </Typography>
                <Typography variant="body2" sx={{
                  color: isOverdue ? '#d32f2f' : '#e65100'
                }}>
                  {isOverdue
                    ? `${orderCount} order${orderCount > 1 ? 's have' : ' has'} exceeded the time limit and require immediate attention!`
                    : `${orderCount} order${orderCount > 1 ? 's are' : ' is'} waiting to be accepted. Continuous sound will play until accepted.`
                  }
                  {!hasUserInteracted && ' ⚠️ Click anywhere on the page to enable sound notifications.'}
                  {hasUserInteracted && !isSoundMuted && ' 🔊 Continuous sound is playing.'}
                  {hasUserInteracted && isSoundMuted && ' 🔇 Sound is muted. Click the sound button to enable alerts.'}
                </Typography>
              </Box>
              <Tooltip title={isSoundMuted ? "Unmute Sound" : "Mute Sound"}>
                <IconButton
                  onClick={() => setIsSoundMuted(!isSoundMuted)}
                  sx={{
                    bgcolor: isSoundMuted ? '#f44336' : '#4caf50',
                    color: 'white',
                    '&:hover': {
                      bgcolor: isSoundMuted ? '#d32f2f' : '#388e3c'
                    }
                  }}
                >
                  {isSoundMuted ? <VolumeOffIcon /> : <VolumeUpIcon />}
                </IconButton>
              </Tooltip>
            </Box>
          );
        }
        return null;
      })()}

      <Box sx={{ px: { xs: 0, sm: 2, md: 10 }, pb: 2 }}>
        {filteredOrders.length === 0 ? (
          <Alert sx={{ fontSize: '1.2rem', fontWeight: 'bold' }} severity="info">No orders available</Alert>
        ) : (
          <Stack spacing={3}>
            {filteredOrders.map((item, no) => {
              const timerState = timers[item._id];
              const isOverdue = timerState?.isOverdue || false;

              return (
                <Paper
                  key={item._id}
                  elevation={isOverdue ? 8 : 2}
                  sx={{
                    borderRadius: 3,
                    p: { xs: 2, sm: 3 },
                    bgcolor: item.orderType === 'room' ? '#eef7ff' : '#fff',
                    width: '100%',
                    border: isOverdue ? '2px solid #f44336' : (item.orderType === 'room' ? '1px solid #1976d2' : 'none'),
                    position: 'relative',
                    animation: isOverdue ? 'pulse 2s infinite' : 'none'
                  }}
                >
                  {/* Priority Badge for Placed and Overdue Orders */}
                  {(isOverdue || item.OrderStatus?.toLowerCase() === 'placed') && (
                    <Box sx={{
                      position: 'absolute',
                      top: -10,
                      right: 20,
                      zIndex: 1,
                      bgcolor: isOverdue ? '#f44336' : '#ff9800',
                      color: 'white',
                      px: 2,
                      py: 0.5,
                      borderRadius: 2,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 0.5,
                      boxShadow: `0 2px 8px ${isOverdue ? 'rgba(244, 67, 54, 0.3)' : 'rgba(255, 152, 0, 0.3)'}`
                    }}>
                      <PriorityHighIcon fontSize="small" />
                      <Typography variant="caption" sx={{ fontWeight: 700 }}>
                        {isOverdue ? 'PRIORITY' : 'NEW ORDER'}
                      </Typography>
                      {!isSoundMuted && (
                        <VolumeUpIcon fontSize="small" sx={{ animation: 'pulse 1s infinite' }} />
                      )}
                    </Box>
                  )}

                  <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: 0 }}>
                    {/* Section 1: Header */}
                    <Box sx={{ flex: 1, minWidth: 0, pr: { md: 2 }, pb: { xs: 2, md: 0 } }}>
                      <Typography variant="h6" sx={{ fontWeight: 700, color: '#222', mb: 0.5 }}>{'New Regal Palace'}</Typography>
                      <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
                        <Chip label={`ID: ${item._id ? `ORD${item._id.slice(-5).toUpperCase()}` : 'Unknown'}`} size="small" sx={{ fontWeight: 700, bgcolor: '#e3f7ff', color: '#1976d2' }} />
                        {/* Status Chip */}
                        <Chip
                          label={item.OrderStatus?.charAt(0).toUpperCase() + item.OrderStatus?.slice(1)}
                          color={
                            item.OrderStatus === 'preparing' ? 'primary' :
                              item.OrderStatus === 'ready' ? 'success' :
                                item.OrderStatus === 'placed' ? 'warning' :
                                  item.OrderStatus === 'dispatch' ? 'secondary' :
                                    item.OrderStatus === 'delivered' ? 'success' :
                                      item.OrderStatus === 'cancelled' ? 'error' : 'default'
                          }
                          size="small"
                          sx={{ fontWeight: 700, ml: 0.5 }}
                        />
                        <Typography variant="body2" color="text.secondary">{item.orderType === 'room' ? `ROOM ${item.roomNumber}` : (item.customerId?.CustomerName || 'Customer').toUpperCase()}</Typography>
                        {item.orderType === 'room' && (
                          <Chip
                            icon={<PersonIcon />}
                            label="Room Order"
                            size="small"
                            sx={{
                              fontWeight: 700,
                              bgcolor: '#e3f2fd',
                              color: '#1565c0',
                              fontSize: '0.7rem',
                              ml: 1
                            }}
                          />
                        )}
                        {item.deliveryAddress && item.orderType !== 'room' && (
                          <Chip
                            icon={<LocationOnIcon />}
                            label="Delivery"
                            size="small"
                            sx={{
                              fontWeight: 700,
                              bgcolor: '#e8f5e8',
                              color: '#2e7d32',
                              fontSize: '0.7rem'
                            }}
                          />
                        )}
                        <Tooltip title={item.orderType === 'room' ? `Call Guest (${item.guestMobile})` : `Call ${item.customerId?.CustomerName || 'Customer'} (${item.customerId?.CustomerMob || 'N/A'})`}>
                          <IconButton
                            color="primary"
                            size="small"
                            onClick={() => {
                              const phoneNumber = item.orderType === 'room' ? item.guestMobile : item.customerId?.CustomerMob;
                              if (phoneNumber) {
                                window.open(`tel:${phoneNumber}`, '_blank');
                              } else {
                                alert('Phone number not available');
                              }
                            }}
                          >
                            <CallIcon />
                          </IconButton>
                        </Tooltip>
                      </Stack>

                      {/* Delivery Address in Header Section */}
                      {item.orderType === 'room' ? (
                        <Box sx={{
                          mt: 1, p: 1.5, bgcolor: '#e3f2fd', borderRadius: 1, border: '1px solid #bbdefb', borderLeft: '4px solid #1976d2'
                        }}>
                          <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#1976d2', mb: 0.5 }}>
                            🏨 Room Order
                          </Typography>
                          <Typography variant="body2" sx={{ color: '#1565c0', fontWeight: 500 }}>
                            Room: {item.roomNumber} | Guest Mobile: {item.guestMobile}
                          </Typography>
                        </Box>
                      ) : item.deliveryAddress && (
                        <Box sx={{
                          mt: 1,
                          p: 1.5,
                          bgcolor: '#e3f2fd',
                          borderRadius: 1,
                          border: '1px solid #bbdefb',
                          borderLeft: '4px solid #1976d2'
                        }}>
                          <Typography variant="subtitle2" sx={{
                            fontWeight: 700,
                            color: '#1976d2',
                            mb: 0.5,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 0.5
                          }}>
                            📍 Delivery Address:
                          </Typography>
                          <Typography variant="body2" sx={{
                            color: '#1565c0',
                            lineHeight: 1.4,
                            fontWeight: 500
                          }}>
                            {  `${item.deliveryAddress.fullAddress} ,${item.deliveryAddress.street}, ${item.deliveryAddress.city}, ${item.deliveryAddress.state} ${item.deliveryAddress.zipCode}`}
                          </Typography>
                        </Box>
                      )}

                      {/* Order Timeline */}
                      {orderStatus !== 'cancelled' ? (
                        <Stack direction="row" spacing={2} alignItems="center" sx={{ mt: 0.5, flexWrap: 'wrap' }}>
                          {/* Placed */}
                          <Stack alignItems="center" spacing={0.5}>
                            <AccessTimeIcon fontSize="small" color="success" />
                            <Typography variant="caption" color="success.main">Placed</Typography>
                            <Typography variant="caption" color="text.secondary">
                              {getStatusTimestamp(item, 'placed')?.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </Typography>
                          </Stack>

                          {/* Accepted/Preparing */}
                          {getStatusTimestamp(item, 'preparing') && (
                            <>
                              <Box sx={{ width: 2, height: 32, bgcolor: '#e0e0e0', mx: 1, borderRadius: 1 }} />
                              <Stack alignItems="center" spacing={0.5}>
                                <AccessTimeIcon fontSize="small" color="primary" />
                                <Typography variant="caption" color="primary.main">Accepted</Typography>
                                <Typography variant="caption" color="text.secondary">
                                  {getStatusTimestamp(item, 'preparing').toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </Typography>
                              </Stack>
                            </>
                          )}

                          {/* Ready */}
                          {getStatusTimestamp(item, 'ready') && (
                            <>
                              <Box sx={{ width: 2, height: 32, bgcolor: '#e0e0e0', mx: 1, borderRadius: 1 }} />
                              <Stack alignItems="center" spacing={0.5}>
                                <AccessTimeIcon fontSize="small" color="info" />
                                <Typography variant="caption" color="info.main">Ready</Typography>
                                <Typography variant="caption" color="text.secondary">
                                  {getStatusTimestamp(item, 'ready').toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </Typography>
                              </Stack>
                            </>
                          )}

                          {/* Pickup/Dispatch */}
                          {getStatusTimestamp(item, 'dispatch') && (
                            <>
                              <Box sx={{ width: 2, height: 32, bgcolor: '#e0e0e0', mx: 1, borderRadius: 1 }} />
                              <Stack alignItems="center" spacing={0.5}>
                                <AccessTimeIcon fontSize="small" color="secondary" />
                                <Typography variant="caption" color="secondary.main">Pickup</Typography>
                                <Typography variant="caption" color="text.secondary">
                                  {getStatusTimestamp(item, 'dispatch').toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </Typography>
                              </Stack>
                            </>
                          )}

                          {/* Delivered */}
                          {getStatusTimestamp(item, 'delivered') && (
                            <>
                              <Box sx={{ width: 2, height: 32, bgcolor: '#e0e0e0', mx: 1, borderRadius: 1 }} />
                              <Stack alignItems="center" spacing={0.5}>
                                <AccessTimeIcon fontSize="small" color="success" />
                                <Typography variant="caption" color="success.main">Delivered</Typography>
                                <Typography variant="caption" color="text.secondary">
                                  {getStatusTimestamp(item, 'delivered').toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </Typography>
                              </Stack>
                            </>
                          )}
                        </Stack>
                      ) : (
                        // Cancelled page: show timeline up to last status, then cancelled
                        (() => {
                          const timeline = [];
                          // Always show Placed
                          timeline.push(
                            <Stack key="placed" alignItems="center" spacing={0.5}>
                              <AccessTimeIcon fontSize="small" color="success" />
                              <Typography variant="caption" color="success.main">Placed</Typography>
                              <Typography variant="caption" color="text.secondary">
                                {getStatusTimestamp(item, 'placed')?.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </Typography>
                            </Stack>
                          );

                          // Show Accepted if exists
                          if (getStatusTimestamp(item, 'preparing')) {
                            timeline.push(
                              <Box key="sep-accepted" sx={{ width: 2, height: 32, bgcolor: '#e0e0e0', mx: 1, borderRadius: 1 }} />
                            );
                            timeline.push(
                              <Stack key="accepted" alignItems="center" spacing={0.5}>
                                <AccessTimeIcon fontSize="small" color="primary" />
                                <Typography variant="caption" color="primary.main">Accepted</Typography>
                                <Typography variant="caption" color="text.secondary">
                                  {getStatusTimestamp(item, 'preparing').toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </Typography>
                              </Stack>
                            );
                          }

                          // Show Ready if exists
                          if (getStatusTimestamp(item, 'ready')) {
                            timeline.push(
                              <Box key="sep-ready" sx={{ width: 2, height: 32, bgcolor: '#e0e0e0', mx: 1, borderRadius: 1 }} />
                            );
                            timeline.push(
                              <Stack key="ready" alignItems="center" spacing={0.5}>
                                <AccessTimeIcon fontSize="small" color="info" />
                                <Typography variant="caption" color="info.main">Ready</Typography>
                                <Typography variant="caption" color="text.secondary">
                                  {getStatusTimestamp(item, 'ready').toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </Typography>
                              </Stack>
                            );
                          }

                          // Show Pickup if exists
                          if (getStatusTimestamp(item, 'dispatch')) {
                            timeline.push(
                              <Box key="sep-pickup" sx={{ width: 2, height: 32, bgcolor: '#e0e0e0', mx: 1, borderRadius: 1 }} />
                            );
                            timeline.push(
                              <Stack key="pickup" alignItems="center" spacing={0.5}>
                                <AccessTimeIcon fontSize="small" color="secondary" />
                                <Typography variant="caption" color="secondary.main">Pickup</Typography>
                                <Typography variant="caption" color="text.secondary">
                                  {getStatusTimestamp(item, 'dispatch').toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </Typography>
                              </Stack>
                            );
                          }

                          // Always show Cancelled at the end
                          timeline.push(
                            <Box key="sep-cancelled" sx={{ width: 2, height: 32, bgcolor: '#e0e0e0', mx: 1, borderRadius: 1 }} />
                          );
                          timeline.push(
                            <Stack key="cancelled" alignItems="center" spacing={0.5}>
                              <AccessTimeIcon fontSize="small" color="error" />
                              <Typography variant="caption" color="error.main">Cancelled</Typography>
                              <Typography variant="caption" color="text.secondary">
                                {getStatusTimestamp(item, 'cancelled')?.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </Typography>
                            </Stack>
                          );
                          return <Stack direction="row" spacing={2} alignItems="center" sx={{ mt: 0.5, flexWrap: 'wrap' }}>{timeline}</Stack>;
                        })()
                      )}
                    </Box>
                    {/* Divider between sections (desktop) */}
                    <Divider orientation="vertical" flexItem sx={{ display: { xs: 'none', md: 'block' }, mx: 0, my: 2, borderColor: '#eee' }} />
                    {/* Divider between sections (mobile) */}
                    <Divider sx={{ display: { xs: 'block', md: 'none' }, my: 2, borderColor: '#eee' }} />
                    {/* Section 2: Order Details */}
                    <Box sx={{ flex: 1.2, minWidth: 0, px: { md: 2 }, pb: { xs: 2, md: 0 } }}>
                      <Stack spacing={0.5} sx={{ mb: 1 }}>
                        {item.orderItems?.map((orderItem, idx) => (
                          <Box key={idx} sx={{ display: 'flex', flexDirection: 'column', gap: 0.5, mb: 1 }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              <Typography variant="body2" sx={{ fontWeight: 700, fontSize: 20 }}>{orderItem.quantity}x</Typography>
                              <Typography variant="body2" sx={{ fontWeight: 600, fontSize: 20 }}>{orderItem.dishId?.DishName.toUpperCase() || 'Unknown'}</Typography>
                              <Typography variant="body2" sx={{ color: '#888', ml: 1, fontSize: 20 }}>₹{Number(orderItem.quantity * (orderItem.selectedVariant?.price || orderItem.price || orderItem.dishId?.DishPrice || 0)).toFixed(2)}</Typography>
                            </Box>
                            {/* Variants */}
                            {(orderItem.selectedVariants && orderItem.selectedVariants.length > 0) && (
                              <Box sx={{ ml: 4, display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                                <Typography variant="caption" sx={{ color: '#1976d2', fontWeight: 600 }}>Variants:</Typography>
                                {orderItem.selectedVariants.map((variant, vIdx) => (
                                  <Chip
                                    key={vIdx}
                                    label={`${variant.name}`}
                                    size="small"
                                    sx={{ bgcolor: '#e3f2fd', color: '#1976d2', fontWeight: 500 }}
                                  />
                                ))}
                              </Box>
                            )}

                            {/* Addons */}
                            {orderItem.selectedAddons && orderItem.selectedAddons.length > 0 && (
                              <Box sx={{ ml: 4, display: 'flex', flexWrap: 'wrap', gap: 1, mt: 0.5 }}>
                                <Typography variant="caption" sx={{ color: '#43a047', fontWeight: 600 }}>Addons:</Typography>
                                {orderItem.selectedAddons.map((addon, aIdx) => (
                                  <Chip
                                    key={aIdx}
                                    label={`${addon.name} (+₹${addon.price})`}
                                    size="small"
                                    sx={{ bgcolor: '#e8f5e9', color: '#388e3c', fontWeight: 500 }}
                                  />
                                ))}
                              </Box>
                            )}
                          </Box>
                        ))}
                      </Stack>
                      <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 1 }}>
                        <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Total</Typography>
                        {(item.paymentMethod === 'Cash' || item.paymentMethod === 'Cash on Delivery') ? (
                          <Chip
                            label={item.orderType === 'room' ? `UNPAID: ₹${Number(item.totalAmount || item.orderAmount || item.OrderAmount || 0).toFixed(2)}` : `COD: ₹${Number(item.totalAmount || item.orderAmount || item.OrderAmount || 0).toFixed(2)}`}
                            color={'error'}
                            size="small"
                            sx={{ fontWeight: 700 }}
                            icon={<PriorityHighIcon />}
                          />
                        ) : (item.paymentStatus === 'paid' || item.paymentStatus === 'completed') ? (
                          <Chip
                            label={'PAID ONLINE'}
                            color={'success'}
                            size="small"
                            sx={{ fontWeight: 700 }}
                          />
                        ) : null}
                        <Typography variant="h6" sx={{ fontWeight: 900, color: '#1976d2', ml: 1 }}>₹{Number(item.totalAmount || item.orderAmount || item.OrderAmount || 0).toFixed(2)}</Typography>
                        <Tooltip title="Print KOT">
                          <IconButton onClick={() => printKOT(item)} color="primary">
                            <PrintIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Stack>

                      {/* Taxes and Discounts Dropdown */}
                      <Accordion
                        sx={{
                          mb: 1,
                          boxShadow: 'none',
                          border: '1px solid #e0e0e0',
                          borderRadius: 1,
                          '&:before': { display: 'none' }
                        }}
                      >
                        <AccordionSummary
                          expandIcon={<ExpandMoreIcon />}
                          sx={{
                            py: 0.5,
                            px: 1.5,
                            '&:hover': { bgcolor: '#f5f5f5' }
                          }}
                        >
                          <Stack direction="row" spacing={1} alignItems="center">
                            <ReceiptIcon fontSize="small" color="primary" />
                            <Typography variant="subtitle2" sx={{ fontWeight: 600, color: '#1976d2' }}>
                              View Taxes & Discounts
                            </Typography>
                            <Chip
                              label="Breakdown"
                              size="small"
                              sx={{
                                bgcolor: '#e3f2fd',
                                color: '#1976d2',
                                fontSize: '0.7rem',
                                height: 20
                              }}
                            />
                          </Stack>
                        </AccordionSummary>
                        <AccordionDetails sx={{ pt: 0, pb: 2, px: 2 }}>
                          <Stack spacing={1.5}>
                            {/* Order Items Subtotal */}
                            <Box sx={{
                              p: 1.5,
                              bgcolor: '#f8f9fa',
                              borderRadius: 1,
                              border: '1px solid #e9ecef'
                            }}>
                              <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#495057', mb: 1 }}>
                                📋 Order Items Subtotal
                              </Typography>
                              <Typography variant="body2" sx={{ fontWeight: 600, color: '#6c757d' }}>
                                ₹{Number(item.orderItems?.reduce((sum, orderItem) => sum + (orderItem.quantity * (orderItem.price || orderItem.dishId?.DishPrice || 0)), 0) || 0).toFixed(2)}
                              </Typography>
                            </Box>

                            {/* Packaging Charges */}
                            {(item.charges?.packagingCharge > 0 || item.packagingCharges > 0) && (
                              <Box sx={{
                                p: 1.5,
                                bgcolor: '#fff3cd',
                                borderRadius: 1,
                                border: '1px solid #ffeaa7',
                                borderLeft: '4px solid #f39c12'
                              }}>
                                <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
                                  <LocalTaxiIcon fontSize="small" sx={{ color: '#f39c12' }} />
                                  <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#856404' }}>
                                    Packaging Charges
                                  </Typography>
                                </Stack>
                                <Typography variant="body2" sx={{ fontWeight: 600, color: '#856404' }}>
                                  ₹{item.charges?.packagingCharge || item.packagingCharges || 0}
                                </Typography>
                              </Box>
                            )}

                            {/* Delivery Charges */}
                            {(item.charges?.deliveryCharge > 0 || item.deliveryCharges > 0) ? (
                              <Box sx={{
                                p: 1.5,
                                bgcolor: '#d1ecf1',
                                borderRadius: 1,
                                border: '1px solid #bee5eb',
                                borderLeft: '4px solid #17a2b8'
                              }}>
                                <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
                                  <LocalShippingIcon fontSize="small" sx={{ color: '#17a2b8' }} />
                                  <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#0c5460' }}>
                                    Delivery Charges
                                  </Typography>
                                </Stack>
                                <Typography variant="body2" sx={{ fontWeight: 600, color: '#0c5460' }}>
                                  ₹{item.charges?.deliveryCharge || item.deliveryCharges || 0}
                                </Typography>
                              </Box>
                            ) : (
                              <Box sx={{
                                p: 1.5,
                                bgcolor: '#d4edda',
                                borderRadius: 1,
                                border: '1px solid #c3e6cb',
                                borderLeft: '4px solid #28a745'
                              }}>
                                <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
                                  <LocalShippingIcon fontSize="small" sx={{ color: '#28a745' }} />
                                  <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#155724' }}>
                                    Delivery Charges
                                  </Typography>
                                </Stack>
                                <Typography variant="body2" sx={{ fontWeight: 600, color: '#155724' }}>
                                  Free Delivery
                                </Typography>
                              </Box>
                            )}

                            {/* GST */}
                            {(item.charges?.gst > 0 || item.charges?.gstAmount > 0 || item.gst > 0 || item.gstAmount > 0) && (
                              <Box sx={{
                                p: 1.5,
                                bgcolor: '#f8d7da',
                                borderRadius: 1,
                                border: '1px solid #f5c6cb',
                                borderLeft: '4px solid #dc3545'
                              }}>
                                <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
                                  <ReceiptIcon fontSize="small" sx={{ color: '#dc3545' }} />
                                  <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#721c24' }}>
                                    GST (Goods & Services Tax)
                                  </Typography>
                                </Stack>
                                <Typography variant="body2" sx={{ fontWeight: 600, color: '#721c24' }}>
                                  ₹{Number(getGSTAmount(item)).toFixed(2)}
                                </Typography>
                              </Box>
                            )}

                            {/* Government Taxes - Show even if GST is 0 to indicate tax compliance */}
                            <Box sx={{
                              p: 1.5,
                              bgcolor: '#f8d7da',
                              borderRadius: 1,
                              border: '1px solid #f5c6cb',
                              borderLeft: '4px solid #dc3545'
                            }}>
                              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
                                <ReceiptIcon fontSize="small" sx={{ color: '#dc3545' }} />
                                <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#721c24' }}>
                                  Government Taxes
                                </Typography>
                              </Stack>
                              <Stack spacing={0.5}>
                                <Typography variant="body2" sx={{ fontWeight: 600, color: '#721c24' }}>
                                  GST (Goods & Services Tax): ₹{Number(getGSTAmount(item)).toFixed(2)}
                                </Typography>
                                {/* Add other government taxes here if needed */}
                                <Typography variant="caption" sx={{ color: '#721c24', fontStyle: 'italic' }}>
                                  Tax compliant as per government regulations
                                </Typography>
                              </Stack>
                            </Box>

                            {/* Applied Coupon/Discount */}
                            {item.appliedCoupon && (
                              <Box sx={{
                                p: 1.5,
                                bgcolor: '#d1f2eb',
                                borderRadius: 1,
                                border: '1px solid #a8e6cf',
                                borderLeft: '4px solid #00b894'
                              }}>
                                <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
                                  <DiscountIcon fontSize="small" sx={{ color: '#00b894' }} />
                                  <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#00695c' }}>
                                    Coupon Discount ({item.appliedCoupon.code})
                                  </Typography>
                                </Stack>
                                <Typography variant="body2" sx={{ fontWeight: 600, color: '#00695c' }}>
                                  -₹{Number(item.appliedCoupon.discount || 0).toFixed(2)}
                                </Typography>
                              </Box>
                            )}

                            {/* Final Total */}
                            <Box sx={{
                              p: 1.5,
                              bgcolor: '#e3f2fd',
                              borderRadius: 1,
                              border: '2px solid #1976d2',
                              borderLeft: '4px solid #1976d2'
                            }}>
                              <Typography variant="subtitle1" sx={{ fontWeight: 900, color: '#1976d2', mb: 0.5 }}>
                                💰 Final Total
                              </Typography>
                              <Typography variant="h6" sx={{ fontWeight: 900, color: '#1976d2' }}>
                                ₹{Number(item.totalAmount || item.orderAmount || item.OrderAmount || 0).toFixed(2)}
                              </Typography>
                            </Box>
                          </Stack>
                        </AccordionDetails>
                      </Accordion>

                      {/* Special Instructions */}
                      {item.specialInstructions && (
                        <Box sx={{
                          mt: 1,
                          p: 1.5,
                          bgcolor: '#fff3e0',
                          borderRadius: 2,
                          border: '1px solid #ffb74d',
                          borderLeft: '4px solid #ff9800'
                        }}>
                          <Typography variant="subtitle2" sx={{
                            fontWeight: 700,
                            color: '#e65100',
                            mb: 0.5,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 0.5
                          }}>
                            📝 Special Instructions:
                          </Typography>
                          <Typography variant="body2" sx={{
                            color: '#bf360c',
                            fontStyle: 'italic',
                            lineHeight: 1.4
                          }}>
                            "{item.specialInstructions}"
                          </Typography>
                        </Box>
                      )}

                      {/* Action Buttons based on status */}
                      {item.OrderStatus === 'placed' && (
                        <Box sx={{ mb: 1 }}>
                          {(() => {
                            const timerState = timers[item._id];
                            const isOverdue = timerState?.isOverdue || false;
                            const timeRemaining = timerState?.timeRemaining || 0;

                            return (
                              <Stack spacing={1}>
                                <Box sx={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 1,
                                  p: 1,
                                  borderRadius: 1,
                                  bgcolor: isOverdue ? '#ffebee' : '#e8f5e8',
                                  border: `2px solid ${isOverdue ? '#f44336' : '#4caf50'}`,
                                  borderLeft: `4px solid ${isOverdue ? '#f44336' : '#4caf50'}`
                                }}>
                                  <AccessTimeIcon
                                    sx={{
                                      color: isOverdue ? '#f44336' : '#4caf50',
                                      animation: isOverdue ? 'pulse 1s infinite' : 'none'
                                    }}
                                  />
                                  <Typography
                                    variant="subtitle2"
                                    sx={{
                                      fontWeight: 700,
                                      color: isOverdue ? '#f44336' : '#4caf50'
                                    }}
                                    className={isOverdue ? 'overdue-timer' : ''}
                                  >
                                    {isOverdue ? 'OVERDUE' : 'Acceptance Timer'}: {formatTimeRemaining(timeRemaining)}
                                  </Typography>
                                  {isOverdue && (
                                    <PriorityHighIcon
                                      sx={{
                                        color: '#f44336',
                                        animation: 'pulse 1s infinite'
                                      }}
                                    />
                                  )}
                                </Box>

                                <Button
                                  variant="contained"
                                  color={isOverdue ? "error" : "success"}
                                  sx={{
                                    fontWeight: 700,
                                    borderRadius: 2,
                                    px: 3,
                                    py: 1,
                                    fontSize: 15,
                                    width: { xs: '100%', sm: 'auto' },
                                    bgcolor: isOverdue ? '#f44336' : '#4caf50',
                                    '&:hover': {
                                      bgcolor: isOverdue ? '#d32f2f' : '#388e3c'
                                    },
                                    animation: isOverdue ? 'pulse 1s infinite' : 'none',
                                    boxShadow: isOverdue ? '0 0 10px rgba(244, 67, 54, 0.5)' : 'none'
                                  }}
                                  onClick={() => handleUpdateStatus(item, 'preparing')}
                                  startIcon={isOverdue ? <PriorityHighIcon /> : <AccessTimeIcon />}
                                >
                                  {isOverdue ? 'URGENT: Accept Order' : 'Accept Order'}
                                </Button>
                              </Stack>
                            );
                          })()}
                        </Box>
                      )}
                      {item.OrderStatus === 'preparing' && (
                        <Box sx={{ mb: 1 }}>
                          {(() => {
                            const timerState = timers[item._id];
                            const isOverdue = timerState?.isOverdue || false;
                            const timeRemaining = timerState?.timeRemaining || 0;
                            const prepTime = timerState?.prepTime || 0;
                            const totalPrepMinutes = Math.floor(prepTime / 60000);

                            return (
                              <Stack spacing={1}>
                                <Box sx={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 1,
                                  p: 1,
                                  borderRadius: 1,
                                  bgcolor: isOverdue ? '#fff3e0' : '#e3f2fd',
                                  border: `2px solid ${isOverdue ? '#ff9800' : '#2196f3'}`,
                                  borderLeft: `4px solid ${isOverdue ? '#ff9800' : '#2196f3'}`
                                }}>
                                  <AccessTimeIcon
                                    sx={{
                                      color: isOverdue ? '#ff9800' : '#2196f3',
                                      animation: isOverdue ? 'pulse 1s infinite' : 'none'
                                    }}
                                  />
                                  <Typography
                                    variant="subtitle2"
                                    sx={{
                                      fontWeight: 700,
                                      color: isOverdue ? '#ff9800' : '#2196f3'
                                    }}
                                    className={isOverdue ? 'overdue-timer' : ''}
                                  >
                                    {isOverdue ? 'OVERDUE' : 'Prep Timer'} ({totalPrepMinutes}min): {formatTimeRemaining(timeRemaining)}
                                  </Typography>
                                  {isOverdue && (
                                    <PriorityHighIcon
                                      sx={{
                                        color: '#ff9800',
                                        animation: 'pulse 1s infinite'
                                      }}
                                    />
                                  )}
                                </Box>

                                <Button
                                  variant="contained"
                                  color={isOverdue ? "warning" : "info"}
                                  sx={{
                                    fontWeight: 700,
                                    borderRadius: 2,
                                    px: 3,
                                    py: 1,
                                    fontSize: 15,
                                    width: { xs: '100%', sm: 'auto' },
                                    bgcolor: isOverdue ? '#ff9800' : '#2196f3',
                                    '&:hover': {
                                      bgcolor: isOverdue ? '#f57c00' : '#1976d2'
                                    },
                                    animation: isOverdue ? 'pulse 1s infinite' : 'none',
                                    boxShadow: isOverdue ? '0 0 10px rgba(255, 152, 0, 0.5)' : 'none'
                                  }}
                                  onClick={() => handleUpdateStatus(item, 'ready')}
                                  startIcon={isOverdue ? <PriorityHighIcon /> : <AccessTimeIcon />}
                                >
                                  {isOverdue ? 'URGENT: Order Ready' : 'Order Ready'}
                                </Button>
                              </Stack>
                            );
                          })()}
                        </Box>
                      )}
                      {item.OrderStatus === 'ready' && (
                        <Button
                          variant="contained"
                          color="secondary"
                          sx={{ fontWeight: 700, borderRadius: 2, px: 3, py: 1, fontSize: 15, width: { xs: '100%', sm: 'auto' }, mb: 1 }}
                          onClick={() => handleUpdateStatus(item, 'dispatch')}
                          startIcon={<AccessTimeIcon />}
                        >
                          Mark Order Pickup
                        </Button>
                      )}
                      {item.OrderStatus === 'dispatch' && (
                        <Button
                          variant="contained"
                          color="success"
                          sx={{ fontWeight: 700, borderRadius: 2, px: 3, py: 1, fontSize: 15, width: { xs: '100%', sm: 'auto' }, mb: 1 }}
                          onClick={() => handleUpdateStatus(item, 'delivered')}
                          startIcon={<AccessTimeIcon />}
                        >
                          Mark Delivered
                        </Button>
                      )}
                      {/* Cancel Order button for all except delivered/cancelled pages */}
                      {orderStatus !== 'delivered' && orderStatus !== 'cancelled' && item.OrderStatus !== 'delivered' && item.OrderStatus !== 'cancelled' && (
                        <Button
                          variant="outlined"
                          color="error"
                          sx={{ fontWeight: 700, borderRadius: 2, px: 3, py: 1, fontSize: 15, width: { xs: '100%', sm: 'auto' }, mb: 1, ml: 1 }}
                          onClick={() => handleCancelClick(item)}
                        >
                          Cancel Order
                        </Button>
                      )}
                    </Box>
                    {/* Divider between sections (desktop) */}
                    <Divider orientation="vertical" flexItem sx={{ display: { xs: 'none', md: 'block' }, mx: 0, my: 2, borderColor: '#eee' }} />
                    {/* Divider between sections (mobile) */}
                    <Divider sx={{ display: { xs: 'block', md: 'none' }, my: 2, borderColor: '#eee' }} />
                    {/* Section 3: Delivery/Partner Details */}
                    <Box sx={{ flex: 1, minWidth: 0, pl: { md: 2 } }}>
                      {item.orderType !== 'room' && (item.assignedRider ? (
                        <>
                          <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 1 }}>
                            <Avatar src={item.assignedRider?.avatar || ''} sx={{ width: 40, height: 40 }}>
                              <PersonIcon />
                            </Avatar>
                            <Box>
                              <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                                Rider: {item.assignedRider?.name || 'Unknown'}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {item.assignedRider?.phone || item.assignedRider?.email || 'N/A'}
                              </Typography>
                            </Box>
                            <Tooltip title={`Call ${item.assignedRider?.name || 'Rider'}`}>
                              <IconButton
                                color="success"
                                onClick={() => {
                                  const phoneNumber = item.assignedRider?.phone;
                                  if (phoneNumber) {
                                    window.open(`tel:${phoneNumber}`, '_blank');
                                  } else {
                                    alert('Phone number not available');
                                  }
                                }}
                              >
                                <CallIcon />
                              </IconButton>
                            </Tooltip>
                          </Stack>

                          {/* Reassign Rider Button - Show for ready and dispatch status */}
                          {(item.OrderStatus === 'ready' || item.OrderStatus === 'dispatch') && (
                            <Button
                              variant="outlined"
                              color="warning"
                              size="small"
                              sx={{ fontWeight: 600, borderRadius: 2, px: 2, py: 1, fontSize: 13, width: '100%', mb: 1 }}
                              onClick={() => handleUnassignOrder(item)}
                              startIcon={<LocalTaxiIcon />}
                            >
                              Reassign Rider
                            </Button>
                          )}
                        </>
                      ) : (
                        <>
                          <Box sx={{
                            p: 2,
                            bgcolor: '#fff3e0',
                            borderRadius: 2,
                            border: '1px solid #ffb74d',
                            mb: 1
                          }}>
                            <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#e65100' }}>
                              🚴 Rider Not Assigned Yet
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {item.OrderStatus === 'preparing' ? 'Order is being prepared' : 'Waiting for rider assignment'}
                            </Typography>
                          </Box>

                          {/* Notify Riders Button - Show for preparing and ready status when no rider assigned */}
                          {(item.OrderStatus === 'preparing' || item.OrderStatus === 'ready') && (
                            <Stack direction="row" spacing={1} sx={{ mb: 1 }}>
                              <Button
                                variant="contained"
                                color="primary"
                                size="small"
                                sx={{
                                  fontWeight: 600,
                                  borderRadius: 2,
                                  px: 1,
                                  py: 1,
                                  fontSize: 13,
                                  flex: 1,
                                  bgcolor: '#2196f3',
                                  '&:hover': {
                                    bgcolor: '#1976d2'
                                  }
                                }}
                                onClick={() => handleNotifyRiders(item)}
                                startIcon={<LocalTaxiIcon />}
                              >
                                Notify All
                              </Button>
                              <Button
                                variant="outlined"
                                color="primary"
                                size="small"
                                sx={{
                                  fontWeight: 600,
                                  borderRadius: 2,
                                  px: 1,
                                  py: 1,
                                  fontSize: 13,
                                  flex: 1,
                                }}
                                onClick={(e) => handleOpenAssignMenu(e, item._id)}
                                startIcon={<PersonIcon />}
                              >
                                Assign
                              </Button>
                            </Stack>
                          )}
                        </>
                      ))}

                      {/* Quick Address Summary */}
                      {item.orderType === 'room' ? (
                        <Box sx={{ mb: 1, p: 1, bgcolor: '#e3f2fd', borderRadius: 1, border: '1px solid #bbdefb' }}>
                          <Typography variant="caption" sx={{ fontWeight: 600, color: '#1565c0', display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            🏨 Room {item.roomNumber}
                          </Typography>
                        </Box>
                      ) : item.deliveryAddress && (
                        <Box sx={{
                          mb: 1,
                          p: 1,
                          bgcolor: '#f5f5f5',
                          borderRadius: 1,
                          border: '1px solid #e0e0e0'
                        }}>
                          <Typography variant="caption" sx={{
                            fontWeight: 600,
                            color: '#666',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 0.5
                          }}>
                            📍 {item.deliveryAddress.city || item.deliveryAddress.street || 'Delivery Address'}
                          </Typography>
                        </Box>
                      )}

                      <Button
                        variant="outlined"
                        color="info"
                        sx={{ fontWeight: 700, borderRadius: 2, px: 3, py: 1, fontSize: 15, width: { xs: '100%', sm: 'auto' } }}
                        startIcon={<SupportAgentIcon />}
                      >
                        Support
                      </Button>
                    </Box>
                  </Box>
                </Paper>
              )
            }
            )}
          </Stack>
        )}
        <Dialog sx={{ borderRadius: 50 }} open={opendialog} onClose={closedialogbox}>
          <DialogTitle>
            Order Details
          </DialogTitle>
          <DialogContent>
            <DialogContentText>
              {selectedDish ? (
                <>

                  <Typography variant='inherit'>
                    Order Id: {selectedDish._id ? `ORD${selectedDish._id.slice(-5).toUpperCase()}` : selectedDish._id}
                  </Typography>
                  <Typography variant="inherit" color="initial">
                    Customer Name: {selectedDish.customerId?.CustomerName}
                  </Typography>
                  <Typography variant="inherit" color="initial">
                    Customer Mobile No: {selectedDish.customerId?.CustomerMob}
                  </Typography>
                  <Typography variant='inherit'>
                    Status: {selectedDish?.OrderStatus}
                  </Typography>
                  <Typography variant='inherit'>
                    Date: {new Date(selectedDish?.orderDate || selectedDish?.OrderDate || selectedDish?.createdAt).toLocaleString()}
                  </Typography>

                  {/* Rider Information in Dialog */}
                  {selectedDish?.assignedRider ? (
                    <Box sx={{
                      mt: 2,
                      p: 2,
                      bgcolor: '#e8f5e9',
                      borderRadius: 2,
                      border: '1px solid #a5d6a7',
                      borderLeft: '4px solid #4caf50'
                    }}>
                      <Typography variant="h6" sx={{
                        fontWeight: 700,
                        color: '#2e7d32',
                        mb: 1,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 0.5
                      }}>
                        🚴 Assigned Rider:
                      </Typography>
                      <Typography variant="body1" sx={{
                        color: '#1b5e20',
                        fontWeight: 600
                      }}>
                        <strong>Name:</strong> {selectedDish.assignedRider.name}
                      </Typography>
                      <Typography variant="body1" sx={{
                        color: '#1b5e20',
                        fontWeight: 600
                      }}>
                        <strong>Contact:</strong> {selectedDish.assignedRider.phone}
                      </Typography>
                    </Box>
                  ) : (
                    <Box sx={{
                      mt: 2,
                      p: 2,
                      bgcolor: '#fff3e0',
                      borderRadius: 2,
                      border: '1px solid #ffb74d',
                      borderLeft: '4px solid #ff9800'
                    }}>
                      <Typography variant="h6" sx={{
                        fontWeight: 700,
                        color: '#e65100',
                        mb: 0.5
                      }}>
                        🚴 Rider Not Assigned Yet
                      </Typography>
                      <Typography variant="body2" sx={{ color: '#bf360c' }}>
                        Waiting for rider assignment
                      </Typography>
                    </Box>
                  )}

                  {/* Delivery Address in Dialog */}
                  {selectedDish?.orderType === 'room' ? (
                    <Box sx={{ mt: 2, p: 2, bgcolor: '#e3f2fd', borderRadius: 2, border: '1px solid #bbdefb', borderLeft: '4px solid #1976d2' }}>
                       <Typography variant="h6" sx={{ fontWeight: 700, color: '#1976d2', mb: 1 }}>
                          🏨 Room Order Details
                       </Typography>
                       <Typography variant="body1" sx={{ color: '#1565c0', mb: 1 }}>
                          <strong>Room Number:</strong> {selectedDish.roomNumber}
                       </Typography>
                       <Typography variant="body1" sx={{ color: '#1565c0' }}>
                          <strong>Guest Mobile:</strong> {selectedDish.guestMobile}
                       </Typography>
                    </Box>
                  ) : selectedDish?.deliveryAddress && (
                    <Box sx={{
                      mt: 2,
                      p: 2,
                      bgcolor: '#e3f2fd',
                      borderRadius: 2,
                      border: '1px solid #bbdefb',
                      borderLeft: '4px solid #1976d2'
                    }}>
                      <Typography variant="h6" sx={{
                        fontWeight: 700,
                        color: '#1976d2',
                        mb: 1,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 0.5
                      }}>
                        📍 Delivery Address:
                      </Typography>
                      <Typography variant="body1" sx={{
                        color: '#1565c0',
                        lineHeight: 1.5,
                        p: 1,
                        bgcolor: 'rgba(255,255,255,0.5)',
                        borderRadius: 1,
                        fontWeight: 500
                      }}>
                        {selectedDish.deliveryAddress.fullAddress || `${selectedDish.deliveryAddress.street}, ${selectedDish.deliveryAddress.city}, ${selectedDish.deliveryAddress.state} ${selectedDish.deliveryAddress.zipCode}`}
                      </Typography>
                      {selectedDish.deliveryAddress.street && (
                        <Typography variant="body2" sx={{ color: '#1976d2', mt: 1 }}>
                          <strong>Street:</strong> {selectedDish.deliveryAddress.street}
                        </Typography>
                      )}
                      {selectedDish.deliveryAddress.city && (
                        <Typography variant="body2" sx={{ color: '#1976d2' }}>
                          <strong>City:</strong> {selectedDish.deliveryAddress.city}
                        </Typography>
                      )}
                      {selectedDish.deliveryAddress.state && (
                        <Typography variant="body2" sx={{ color: '#1976d2' }}>
                          <strong>State:</strong> {selectedDish.deliveryAddress.state}
                        </Typography>
                      )}
                      {selectedDish.deliveryAddress.zipCode && (
                        <Typography variant="body2" sx={{ color: '#1976d2' }}>
                          <strong>ZIP Code:</strong> {selectedDish.deliveryAddress.zipCode}
                        </Typography>
                      )}
                    </Box>
                  )}

                  {/* Special Instructions in Dialog */}
                  {selectedDish?.specialInstructions && (
                    <Box sx={{
                      mt: 2,
                      p: 2,
                      bgcolor: '#fff3e0',
                      borderRadius: 2,
                      border: '1px solid #ffb74d',
                      borderLeft: '4px solid #ff9800'
                    }}>
                      <Typography variant="h6" sx={{
                        fontWeight: 700,
                        color: '#e65100',
                        mb: 1,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 0.5
                      }}>
                        📝 Special Instructions:
                      </Typography>
                      <Typography variant="body1" sx={{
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

                  <Typography variant="h6" color="initial">
                    <b>Order Items:</b>
                  </Typography>

                  <ul>
                    {selectedDish.orderItems?.map((orderItem, idx) => (
                      <li key={idx}>
                        <Typography variant="h6" color="initial">
                          {orderItem.quantity} x {orderItem.dishName || orderItem.dishId?.DishName || 'Unknown Dish'} ₹{Number(orderItem.quantity * orderItem.price || orderItem.quantity * orderItem.dishId?.DishPrice || 0).toFixed(2)}
                        </Typography>
                        {/* Variants (show only one type, prefer selectedVariants if present) */}
                        {orderItem.selectedVariants && orderItem.selectedVariants.length > 0 ? (
                          <Typography variant="body2" sx={{ color: '#1976d2', ml: 2 }}>
                            Variants: {orderItem.selectedVariants.map(v => v.name).join(', ')}
                          </Typography>
                        ) : orderItem.selectedVariant ? (
                          <Typography variant="body2" sx={{ color: '#1976d2', ml: 2 }}>
                            Variant: {orderItem.selectedVariant.name}
                          </Typography>
                        ) : null}
                        {/* Addons with quantity */}
                        {orderItem.selectedAddons && orderItem.selectedAddons.length > 0 && (
                          <Typography variant="body2" sx={{ color: '#43a047', ml: 2 }}>
                            Addons: {orderItem.selectedAddons.map(a => `${a.name}${a.quantity && a.quantity > 1 ? ` x${a.quantity}` : ''}`).join(', ')}
                          </Typography>
                        )}
                      </li>
                    ))}
                  </ul>

                  <Typography variant='h5' >
                    <b> Total: ₹{Number(selectedDish?.totalAmount || selectedDish?.orderAmount || selectedDish?.OrderAmount || 0).toFixed(2)} </b>
                  </Typography>

                  {/* Order Timeline in Dialog */}
                  <Box sx={{
                    mt: 3,
                    p: 2,
                    bgcolor: '#f8f9fa',
                    borderRadius: 2,
                    border: '1px solid #e9ecef'
                  }}>
                    <Typography variant="h6" sx={{
                      fontWeight: 700,
                      color: '#495057',
                      mb: 2,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 0.5
                    }}>
                      ⏰ Order Timeline:
                    </Typography>

                    <Stack spacing={1}>
                      {/* Placed */}
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <AccessTimeIcon fontSize="small" color="success" />
                        <Typography variant="body2" sx={{ fontWeight: 600, color: '#28a745', minWidth: 80 }}>
                          Placed:
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {getStatusTimestamp(selectedDish, 'placed')?.toLocaleString() || 'N/A'}
                        </Typography>
                      </Box>

                      {/* Accepted/Preparing */}
                      {getStatusTimestamp(selectedDish, 'preparing') && (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <AccessTimeIcon fontSize="small" color="primary" />
                          <Typography variant="body2" sx={{ fontWeight: 600, color: '#007bff', minWidth: 80 }}>
                            Accepted:
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            {getStatusTimestamp(selectedDish, 'preparing').toLocaleString()}
                          </Typography>
                        </Box>
                      )}

                      {/* Ready */}
                      {getStatusTimestamp(selectedDish, 'ready') && (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <AccessTimeIcon fontSize="small" color="info" />
                          <Typography variant="body2" sx={{ fontWeight: 600, color: '#17a2b8', minWidth: 80 }}>
                            Ready:
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            {getStatusTimestamp(selectedDish, 'ready').toLocaleString()}
                          </Typography>
                        </Box>
                      )}

                      {/* Pickup/Dispatch */}
                      {getStatusTimestamp(selectedDish, 'dispatch') && (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <AccessTimeIcon fontSize="small" color="secondary" />
                          <Typography variant="body2" sx={{ fontWeight: 600, color: '#6c757d', minWidth: 80 }}>
                            Pickup:
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            {getStatusTimestamp(selectedDish, 'dispatch').toLocaleString()}
                          </Typography>
                        </Box>
                      )}

                      {/* Delivered */}
                      {getStatusTimestamp(selectedDish, 'delivered') && (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <AccessTimeIcon fontSize="small" color="success" />
                          <Typography variant="body2" sx={{ fontWeight: 600, color: '#28a745', minWidth: 80 }}>
                            Delivered:
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            {getStatusTimestamp(selectedDish, 'delivered').toLocaleString()}
                          </Typography>
                        </Box>
                      )}

                      {/* Cancelled */}
                      {getStatusTimestamp(selectedDish, 'cancelled') && (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <AccessTimeIcon fontSize="small" color="error" />
                          <Typography variant="body2" sx={{ fontWeight: 600, color: '#dc3545', minWidth: 80 }}>
                            Cancelled:
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            {getStatusTimestamp(selectedDish, 'cancelled').toLocaleString()}
                          </Typography>
                        </Box>
                      )}
                    </Stack>
                  </Box>
                </>
              ) : (
                <Typography variant="inherit" color="error">
                  No order selected.
                </Typography>
              )}
            </DialogContentText>
          </DialogContent>
          <DialogActions>
            <Button onClick={closedialogbox} color="primary">
              Close
            </Button>
            {selectedDish?.customerId?.CustomerMob && (
              <Button
                color="success"
                variant="outlined"
                startIcon={<CallIcon />}
                onClick={() => {
                  const phoneNumber = selectedDish.customerId.CustomerMob;
                  window.open(`tel:${phoneNumber}`, '_blank');
                }}
              >
                Call Customer
              </Button>
            )}
            {selectedDish?.assignedRider?.phone && (
              <Button
                color="info"
                variant="outlined"
                startIcon={<CallIcon />}
                onClick={() => {
                  const phoneNumber = selectedDish.assignedRider.phone;
                  window.open(`tel:${phoneNumber}`, '_blank');
                }}
              >
                Call Rider
              </Button>
            )}
            <Button
              color="primary"
              variant="outlined"
              startIcon={<PrintIcon />}
              onClick={() => printKOT(selectedDish)}
            >
              Print KOT
            </Button>
            <Button color='primary' variant="contained" onClick={(event) => handleMenuClick(event, selectedDish)}>Update Status</Button>
          </DialogActions>
        </Dialog>
        {/* Cancel Confirmation Dialog */}
        <Dialog open={cancelDialogOpen} onClose={handleCancelClose}>
          <DialogTitle>Cancel Order</DialogTitle>
          <DialogContent>
            <DialogContentText>
              Please select a reason for cancelling this order:
            </DialogContentText>
            <RadioGroup
              value={cancelReason}
              onChange={e => setCancelReason(e.target.value)}
              sx={{ mt: 2 }}
            >
              {cancelReasons.map((reason, idx) => (
                <FormControlLabel key={idx} value={reason} control={<Radio />} label={reason} />
              ))}
            </RadioGroup>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleCancelClose} color="primary">Back</Button>
            <Button onClick={handleCancelConfirm} color="error" variant="contained" disabled={!cancelReason}>Confirm Cancel</Button>
          </DialogActions>
        </Dialog>
      </Box>
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleMenuClose}
      >
        <MenuItem onClick={() => handleUpdateStatus(selectedOrder, 'preparing')}>Preparing</MenuItem>
        <MenuItem onClick={() => handleUpdateStatus(selectedOrder, 'ready')}>Ready</MenuItem>
        <MenuItem onClick={() => handleUpdateStatus(selectedOrder, 'dispatch')}>Dispatch</MenuItem>
        <MenuItem onClick={() => handleUpdateStatus(selectedOrder, 'delivered')}>Delivered</MenuItem>
        <MenuItem onClick={() => handleCancelClick(selectedOrder)}>Cancelled</MenuItem>
      </Menu>

      {/* Direct Assign Menu */}
      <Menu
        anchorEl={assignAnchorEl}
        open={Boolean(assignAnchorEl)}
        onClose={handleCloseAssignMenu}
      >
        <Box sx={{ px: 2, py: 1, borderBottom: '1px solid #eee' }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
            Assign to Rider
          </Typography>
        </Box>
        {loadingRiders ? (
          <MenuItem disabled>Loading riders...</MenuItem>
        ) : onlineRiders.length > 0 ? (
          onlineRiders.map((rider) => (
            <MenuItem key={rider._id} onClick={() => handleDirectAssign(rider._id)}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Avatar src={rider.avatar || ''} sx={{ width: 24, height: 24 }}>
                  <PersonIcon sx={{ fontSize: 16 }} />
                </Avatar>
                <Box>
                  <Typography variant="body2">{rider.name}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {rider.isAvailable ? 'Available' : 'Busy'}
                  </Typography>
                </Box>
              </Box>
            </MenuItem>
          ))
        ) : (
          <MenuItem disabled>No online riders found</MenuItem>
        )}
      </Menu>
    </>
  )
}

export default Orders;
