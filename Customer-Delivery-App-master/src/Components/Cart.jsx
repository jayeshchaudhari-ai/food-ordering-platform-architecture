import api from '../utils/axiosConfig';
import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  Button,
  Card,
  IconButton,
  TextField,
  Divider,
  Snackbar,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Chip,
  FormControl,
  FormLabel,
  RadioGroup,
  FormControlLabel,
  Radio,
  Accordion,
  AccordionSummary,
  AccordionDetails
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import DeleteIcon from '@mui/icons-material/Delete';
import ArrowBackIosNewIcon from '@mui/icons-material/ArrowBackIosNew';
import ScheduleIcon from '@mui/icons-material/Schedule';
import LocalOfferIcon from '@mui/icons-material/LocalOffer';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import { LocationOn as LocationIcon } from '@mui/icons-material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import CalculateIcon from '@mui/icons-material/Calculate';
import RestaurantMenuIcon from '@mui/icons-material/RestaurantMenu';
import { incrementQty, decrementQty, clearCart } from '../ReduxWork/CartSlice';
import { API_BASE_URL } from '../config';
import axios from '../utils/axiosConfig';
import LocationSelector from './LocationSelector';
import SearchIcon from '@mui/icons-material/Search';
import { calculateDistance, getRestaurantLocation } from '../utils/restaurantUtils';
import OptimizedImage from './OptimizedImage';
import { getImageUrl } from '../utils/imageUtils';

const Cart = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { cartItems, cartTotal } = useSelector((state) => state.cart);
  const { userData } = useSelector((state) => state.user || {});
  const [note, setNote] = useState('');
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [charges, setCharges] = useState(null);
  const [selectedAddress, setSelectedAddress] = useState(null);
  const [contact, setContact] = useState(() => localStorage.getItem('userContact') || '');
  const [coupon, setCoupon] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponError, setCouponError] = useState('');
  const [publicPromos, setPublicPromos] = useState([]);
  const [showCouponsModal, setShowCouponsModal] = useState(false);
  const [couponSearch, setCouponSearch] = useState('');
  const [isRecalculatingCoupon, setIsRecalculatingCoupon] = useState(false);
  const [chargesCalculation, setChargesCalculation] = useState({
    packagingCharge: 0,
    deliveryCharge: 0,
    gstAmount: 0,
    subtotal: 0,
    totalCharges: 0,
    grandTotal: 0
  });
  const [restaurantStatus, setRestaurantStatus] = useState({ available: true, message: '' });

  // Fetch charges configuration
  useEffect(() => {
    const fetchCharges = async () => {
      try {
        setLoading(true);
        const response = await api.get(`${API_BASE_URL}/charges`);
        setCharges(response.data);
      } catch (error) {
        console.error('Error fetching charges:', error);
        setError('Failed to load charges configuration');
      } finally {
        setLoading(false);
      }
    };

    fetchCharges();
  }, []);

  // Calculate charges when cart or charges change
  useEffect(() => {
    const calculateCharges = async () => {
      if (!charges || cartItems.length === 0) {
        setChargesCalculation({
          packagingCharge: 0,
          deliveryCharge: 0,
          gstAmount: 0,
          subtotal: 0,
          totalCharges: 0,
          grandTotal: 0
        });
        return;
      }

      try {
        const itemCount = cartItems.reduce((sum, item) => sum + item.qty, 0);
        const distance = selectedAddress && selectedAddress.coordinates ?
          calculateDistance(getRestaurantLocation(), selectedAddress.coordinates) : 0;

        const response = await api.post(`${API_BASE_URL}/charges/calculate`, {
          orderValue: cartTotal,
          itemCount: itemCount,
          distance: distance
        });

        let calcData = response.data;
        if (isRoomOrder) {
          calcData.packagingCharge = 0;
          calcData.deliveryCharge = cartTotal * 0.10;
          
          let gstAmount = 0;
          if (calcData.breakdown?.charges?.gst?.enabled) {
            const subtotal = cartTotal + calcData.packagingCharge + calcData.deliveryCharge;
            gstAmount = (subtotal * calcData.breakdown.charges.gst.percentage) / 100;
          } else if (charges?.gst?.enabled) {
            const subtotal = cartTotal + calcData.packagingCharge + calcData.deliveryCharge;
            gstAmount = (subtotal * charges.gst.percentage) / 100;
          }
          
          calcData.gstAmount = gstAmount;
          calcData.subtotal = cartTotal + calcData.packagingCharge + calcData.deliveryCharge;
          calcData.totalCharges = calcData.packagingCharge + calcData.deliveryCharge + calcData.gstAmount;
          calcData.grandTotal = cartTotal + calcData.totalCharges;
        }

        setChargesCalculation({
          packagingCharge: Math.round(calcData.packagingCharge * 100) / 100,
          deliveryCharge: Math.round(calcData.deliveryCharge * 100) / 100,
          gstAmount: Math.round(calcData.gstAmount * 100) / 100,
          subtotal: Math.round(calcData.subtotal * 100) / 100,
          totalCharges: Math.round(calcData.totalCharges * 100) / 100,
          grandTotal: Math.round(calcData.grandTotal * 100) / 100
        });
      } catch (error) {
        console.error('Error calculating charges:', error);
        // Fallback to manual calculation
        calculateChargesManually();
      }
    };

    calculateCharges();
  }, [charges, cartItems, cartTotal, selectedAddress]);

  // Manual calculation fallback
  const calculateChargesManually = () => {
    if (!charges || cartItems.length === 0) return;

    const itemCount = cartItems.reduce((sum, item) => sum + item.qty, 0);
    const distance = selectedAddress && selectedAddress.coordinates ?
      calculateDistance(getRestaurantLocation(), selectedAddress.coordinates) : 0;

    // Calculate packaging charges
    let packagingCharge = 0;
    if (charges.packaging.enabled && !isRoomOrder) {
      switch (charges.packaging.type) {
        case 'fixed':
          packagingCharge = charges.packaging.value;
          break;
        case 'percentage':
          packagingCharge = (cartTotal * charges.packaging.value) / 100;
          break;
        case 'per_item':
          packagingCharge = itemCount * charges.packaging.value;
          break;
      }
    }

    // Calculate delivery charges
    let deliveryCharge = 0;
    if (isRoomOrder) {
      deliveryCharge = cartTotal * 0.10;
    } else if (charges.delivery.enabled) {
      if (charges.delivery.freeDelivery.enabled &&
        cartTotal >= charges.delivery.freeDelivery.minimumOrder) {
        deliveryCharge = 0;
      } else {
        if (distance <= charges.delivery.baseKm) {
          deliveryCharge = charges.delivery.baseCharge;
        } else {
          const extraKm = distance - charges.delivery.baseKm;
          deliveryCharge = charges.delivery.baseCharge + (extraKm * charges.delivery.perKmCharge);
        }
      }
    }

    // Calculate GST
    let gstAmount = 0;
    if (charges.gst.enabled) {
      const subtotal = cartTotal + packagingCharge + deliveryCharge;
      gstAmount = (subtotal * charges.gst.percentage) / 100;
    }

    const subtotal = cartTotal + packagingCharge + deliveryCharge;
    const totalCharges = packagingCharge + deliveryCharge + gstAmount;
    const grandTotal = cartTotal + totalCharges;

    setChargesCalculation({
      packagingCharge: Math.round(packagingCharge * 100) / 100,
      deliveryCharge: Math.round(deliveryCharge * 100) / 100,
      gstAmount: Math.round(gstAmount * 100) / 100,
      subtotal: Math.round(subtotal * 100) / 100,
      totalCharges: Math.round(totalCharges * 100) / 100,
      grandTotal: Math.round(grandTotal * 100) / 100
    });
  };

  // Fetch available promos
  useEffect(() => {
    const fetchPromocodes = async () => {
      try {
        const response = await api.get(`${API_BASE_URL}/promocodes/public`);
        // The API now returns the data in the correct format
        setPublicPromos(response.data.data || []);
      } catch (error) {
        console.error('Error fetching promocodes:', error);
      }
    };

    fetchPromocodes();
  }, []);

  // Find the most saving coupon
  const bestCoupon = React.useMemo(() => {
    if (!publicPromos.length) return null;
    let max = 0, best = null;
    publicPromos.forEach(promo => {
      if (promo.discountValue > max) {
        max = promo.discountValue;
        best = promo;
      }
    });
    return best;
  }, [publicPromos]);

  const filteredCoupons = publicPromos.filter(promo =>
    promo.promoCode.toLowerCase().includes(couponSearch.toLowerCase()) ||
    (promo.discountType === 'flat' ? `flat ₹${promo.discountValue}` : `${promo.discountValue}%`).includes(couponSearch.toLowerCase())
  );

  const roomSessionStr = localStorage.getItem('roomSession');
  const roomSession = roomSessionStr ? JSON.parse(roomSessionStr) : null;
  const isRoomOrder = roomSession?.isRoomOrder;

  let placeOrder = async () => {
    if (!isRoomOrder && !selectedAddress) {
      setSnackbar({ open: true, message: 'Please select a delivery address', severity: 'error' });
      return;
    }

    let finalItems = []
    cartItems.map((item) =>
      finalItems.push({
        dishId: item._id,
        quantity: item.qty,
        price: item.DishPrice,
        selectedVariant: item.selectedVariant,
        selectedVariants: item.selectedVariants,
        selectedAddons: item.selectedAddons
      })
    )

    let orderReqData = {
      customerId: isRoomOrder ? undefined : userData._id,
      orderType: isRoomOrder ? 'room' : 'delivery',
      roomNumber: isRoomOrder ? roomSession.roomNumber : undefined,
      guestMobile: isRoomOrder ? roomSession.guestMobile : undefined,
      totalAmount: chargesCalculation.grandTotal - (appliedCoupon?.discount || 0),
      orderItems: finalItems,
      specialInstructions: note,
      deliveryAddress: isRoomOrder ? undefined : {
        street: selectedAddress?.street,
        city: selectedAddress?.city,
        state: selectedAddress?.state,
        zipCode: selectedAddress?.zipCode,
        fullAddress: selectedAddress?.fullAddress,
        coordinates: selectedAddress?.coordinates
      },
      charges: chargesCalculation,
      appliedCoupon: appliedCoupon
    }

    // Navigate to payment page with order data
    navigate("/payment", {
      state: {
        orderData: {
          ...orderReqData,
          OrderDate: new Date(),
          OrderStatus: 'pending',
          customerName: isRoomOrder ? roomSession.guestName : userData?.CustomerName,
          customerEmail: isRoomOrder ? '' : userData?.CustomerEmail,
          customerPhone: isRoomOrder ? roomSession.guestMobile : userData?.CustomerMob
        }
      }
    });
  }

  const handleApplyCoupon = async (code) => {
    if (!code) return;
    try {
      const res = await api.post(`${API_BASE_URL}/promocodes/validate`, {
        code,
        orderAmount: chargesCalculation.grandTotal
      });
      if (res.data.success) {
        setAppliedCoupon({ code, discount: res.data.data.discountAmount });
        setCouponError('');
        setSnackbar({ open: true, message: 'Coupon applied successfully!', severity: 'success' });
        setCoupon(code);
      } else {
        setCouponError(res.data.message || 'Invalid coupon');
        setAppliedCoupon(null);
        setSnackbar({ open: true, message: res.data.message || 'Invalid coupon', severity: 'error' });
      }
    } catch (err) {
      console.error('Coupon validation error:', err);
      setCouponError(err.response?.data?.message || 'Server error');
      setAppliedCoupon(null);
      setSnackbar({ open: true, message: err.response?.data?.message || 'Server error', severity: 'error' });
    }
  };

  // Function to recalculate coupon discount based on current cart total
  const recalculateCouponDiscount = async () => {
    if (!appliedCoupon?.code) return;

    try {
      setIsRecalculatingCoupon(true);
      const res = await api.post(`${API_BASE_URL}/promocodes/validate`, {
        code: appliedCoupon.code,
        orderAmount: chargesCalculation.grandTotal
      });

      if (res.data.success) {
        setAppliedCoupon({
          code: appliedCoupon.code,
          discount: res.data.data.discountAmount
        });
      } else {
        // If coupon is no longer valid, remove it
        setAppliedCoupon(null);
        setCoupon('');
        setSnackbar({
          open: true,
          message: res.data.message || 'Coupon is no longer valid',
          severity: 'warning'
        });
      }
    } catch (err) {
      console.error('Error recalculating coupon discount:', err);
      // If there's an error, remove the coupon
      setAppliedCoupon(null);
      setCoupon('');
      setSnackbar({
        open: true,
        message: 'Error recalculating coupon discount',
        severity: 'error'
      });
    } finally {
      setIsRecalculatingCoupon(false);
    }
  };

  // Debounced coupon recalculation
  useEffect(() => {
    if (!appliedCoupon?.code || cartItems.length === 0) return;

    const timeoutId = setTimeout(() => {
      recalculateCouponDiscount();
    }, 500); // 500ms delay

    return () => clearTimeout(timeoutId);
  }, [chargesCalculation.grandTotal, appliedCoupon?.code, cartItems.length]);

  // Auto-deselect coupon if min order is not met
  useEffect(() => {
    if (appliedCoupon) {
      const promo = publicPromos.find(p => p.promoCode === appliedCoupon.code);
      if (promo && promo.minOrder && chargesCalculation.grandTotal < promo.minOrder) {
        setAppliedCoupon(null);
        setCoupon('');
        setSnackbar({ open: true, message: `Coupon removed: min order ₹${promo.minOrder} not met.`, severity: 'warning' });
      }
    }
  }, [chargesCalculation.grandTotal, appliedCoupon, publicPromos]);

  // Empty cart illustration
  const EmptyCartLogo = () => (
    <Box sx={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '60vh',
      width: '100%',
      bgcolor: '#f7fafd',
      p: 3
    }}>
      <Box sx={{
        fontSize: 90,
        mb: 2,
        animation: 'bounce 1s infinite',
        '@keyframes bounce': {
          '0%, 100%': {
            transform: 'translateY(0)',
          },
          '50%': {
            transform: 'translateY(-10px)',
          },
        },
      }}>🛒</Box>
      <Typography variant="h5" sx={{
        color: '#888',
        fontWeight: 700,
        mb: 2,
        textAlign: 'center'
      }}>Your cart is empty</Typography>
      <Button
        variant="contained"

        size="large"
        sx={{
          fontWeight: 700,
          borderRadius: 2,
          background: 'linear-gradient(135deg,rgb(0, 76, 255) 0%,rgb(0, 153, 255) 100%)',
          px: 4,
          py: 1.5,
          boxShadow: 3,
          '&:hover': {
            transform: 'translateY(-2px)',
            boxShadow: 6,
          },
          transition: 'all 0.2s ease-in-out'
        }}
        onClick={() => navigate('/')}
      >
        Explore Menu
      </Button>
    </Box>
  );

  useEffect(() => {
    async function fetchStatus() {
      try {
        const res = await api.get('/restaurant-settings/status');
        if (res.data && res.data.data) {
          // Normalize the status object
          const data = res.data.data;
          let isOpen = true;

          // Robust check for status
          if (data.isOpen !== undefined) {
            isOpen = data.isOpen === true || data.isOpen === 'true';
          } else if (data.available !== undefined) {
            isOpen = data.available === true || data.available === 'true';
          } else if (data.status && data.status.available !== undefined) {
            isOpen = data.status.available === true || data.status.available === 'true';
          }

          const message = data.message || data.status?.message || 'Restaurant is currently closed.';

          setRestaurantStatus({
            available: isOpen,
            message: message
          });
        }
      } catch (e) {
        setRestaurantStatus({ available: true, message: '' });
      }
    }
    fetchStatus();
  }, []);

  return (
    <Box sx={{ bgcolor: '#f7fafd', minHeight: '100vh', pb: { xs: 16, sm: 12 } }}>
      {cartItems.length === 0 ? (
        <EmptyCartLogo />
      ) : (
        <>
          {/* Sticky Header */}
          <Box sx={{
            position: 'sticky',
            top: 0,
            zIndex: 1100,
            bgcolor: 'rgba(255, 255, 255, 0.95)',
            backdropFilter: 'blur(12px)',
            borderBottom: '1px solid rgba(0,0,0,0.05)',
            px: 2,
            py: 1.5,
            display: 'flex',
            alignItems: 'center',
            gap: 1
          }}>
            <IconButton
              onClick={() => navigate(-1)}
              sx={{
                color: '#333',
                bgcolor: '#f5f5f5',
                width: 40,
                height: 40,
                '&:hover': { bgcolor: '#eee' }
              }}
            >
              <ArrowBackIosNewIcon sx={{ fontSize: 20 }} />
            </IconButton>
            <Box>
              <Typography variant="h6" sx={{
                fontWeight: 800,
                color: '#222',
                fontSize: 18,
                lineHeight: 1.2
              }}>
                Your Cart
              </Typography>
              <Typography variant="caption" sx={{
                color: '#666',
                fontWeight: 500
              }}>
                New Regal Palace
              </Typography>
            </Box>
          </Box>

          {/* Cart banner */}
          <Box sx={{ bgcolor: '#e3f7ff', color: '#1976d2', fontWeight: 700, px: 2, py: 1.5, borderRadius: { xs: 1, sm: 2 }, mb: 2, mt: 2, mx: { xs: 1, sm: 5 }, textAlign: 'center', fontSize: { xs: 15, sm: 17 } }}>
            {`You have ${cartItems.length} item${cartItems.length > 1 ? 's' : ''} in your cart`}
          </Box>

          {/* Cart Items */}
          <Box sx={{ mx: { xs: 1, sm: 5 }, mb: 2 }}>
            {cartItems.map((item) => (
              <Card key={item._id} sx={{
                display: 'flex',
                flexDirection: 'row',
                p: 1.5,
                mb: 2,
                borderRadius: 3,
                boxShadow: '0 2px 12px rgba(0,0,0,0.05)',
                border: '1px solid #f0f0f0',
                position: 'relative',
                overflow: 'visible',
                mx: { xs: 1, sm: 5 }
              }}>


                {/* Content */}
                <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <Box>
                    <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#222', lineHeight: 1.2, mb: 0.5 }}>
                      {item.DishName}
                    </Typography>
                    {/* Variants/Addons Text */}
                    {(item.selectedVariants || item.selectedVariant || (item.selectedAddons && item.selectedAddons.length > 0)) && (
                      <Typography variant="caption" sx={{ color: '#666', display: 'block', lineHeight: 1.2, fontSize: 11 }}>
                        {item.selectedVariants && item.selectedVariants.map(v => v.name).join(', ')}
                        {item.selectedVariant && item.selectedVariant.name}
                        {item.selectedAddons && item.selectedAddons.length > 0 && (
                          (item.selectedVariants || item.selectedVariant ? ', ' : '') +
                          item.selectedAddons.map(a => a.name).join(', ')
                        )}
                      </Typography>
                    )}
                  </Box>

                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mt: 1 }}>
                    <Box>
                      <Typography variant="h6" sx={{ fontWeight: 700, color: '#222', fontSize: 16 }}>
                        ₹{item.totalPrice || (item.DishPrice * item.qty)}
                      </Typography>
                      {item.OldPrice && (
                        <Typography variant="caption" sx={{ textDecoration: 'line-through', color: '#999' }}>
                          ₹{item.OldPrice * item.qty}
                        </Typography>
                      )}
                    </Box>

                    {/* Quantity Controls */}
                    <Box sx={{
                      display: 'flex',
                      alignItems: 'center',
                      bgcolor: '#f5f5f5',
                      borderRadius: 2,
                      p: 0.5,
                      border: '1px solid #e0e0e0'
                    }}>
                      <IconButton
                        size="small"
                        onClick={() => dispatch(decrementQty(item.cartItemId || item._id))}
                        sx={{ color: '#d32f2f', p: 0.5 }}
                      >
                        <RemoveIcon fontSize="small" />
                      </IconButton>
                      <Typography sx={{ mx: 1.5, fontWeight: 700, fontSize: 14 }}>
                        {item.qty}
                      </Typography>
                      <IconButton
                        size="small"
                        onClick={() => dispatch(incrementQty(item.cartItemId || item._id))}
                        sx={{ color: '#43a047', p: 0.5 }}
                      >
                        <AddIcon fontSize="small" />
                      </IconButton>
                    </Box>
                  </Box>
                </Box>
              </Card>
            ))}

            {/* Order instructions */}
            <Box sx={{ mx: { xs: 1, sm: 5 }, mb: 2 }}>
              <TextField
                label="Cooking Instructions"
                value={note}
                onChange={e => setNote(e.target.value)}
                borderRadius={3}
                fullWidth
                multiline
                minRows={1}
                maxRows={3}
                sx={{ borderRadius: 1, bgcolor: '#fff' }}
                InputProps={{ style: { color: '#222', background: 'transparent' } }}
                InputLabelProps={{ style: { color: 'grey', fontWeight: 600 } }}
              />
            </Box>

            <Button
              variant="text"
              color="primary"
              startIcon={<AddIcon />}
              sx={{
                fontWeight: 700,
                fontSize: 16,
                ml: 1,
                '&:hover': {
                  bgcolor: 'rgba(25, 118, 210, 0.08)',
                  transform: 'translateY(-1px)'
                },
                transition: 'all 0.2s ease-in-out'
              }}
              onClick={() => navigate('/')}
            >
              + Add more items
            </Button>
          </Box>

          {/* Delivery or Room Section */}
          {isRoomOrder ? (
            <Box sx={{ mx: { xs: 1, sm: 5 }, mb: 2, bgcolor: '#e3f2fd', borderRadius: 3, boxShadow: '0 2px 12px rgba(0,0,0,0.05)', p: 2, border: '1px solid #bbdefb', borderLeft: '4px solid #1976d2' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                <Typography variant="h6" sx={{ fontWeight: 800, color: '#1976d2', fontSize: 18 }}>
                  🏨 Room Order
                </Typography>
              </Box>
              <Typography variant="body1" sx={{ color: '#1565c0', fontWeight: 500 }}>
                Room Number: {roomSession?.roomNumber}
              </Typography>
              <Typography variant="body2" sx={{ color: '#1565c0' }}>
                Guest: {roomSession?.guestName} ({roomSession?.guestMobile})
              </Typography>
            </Box>
          ) : (
            <Box sx={{ mx: { xs: 1, sm: 5 }, mb: 2, bgcolor: '#fff', borderRadius: 3, boxShadow: '0 2px 12px rgba(0,0,0,0.05)', p: 2, border: '1px solid #f0f0f0' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                <LocationOnIcon sx={{ color: '#1976d2', fontSize: 24 }} />
                <Typography variant="h6" sx={{ fontWeight: 800, color: '#222', fontSize: 18 }}>
                  Delivery Address
                </Typography>
              </Box>
              <LocationSelector
                onAddressSelect={setSelectedAddress}
                selectedAddressId={selectedAddress?._id}
                title=""
                showAddButton={true}
              />
            </Box>
          )}



          {/* Promo Code Section */}
          <Box sx={{ mx: { xs: 1, sm: 5 }, mb: 2, bgcolor: '#fff', borderRadius: 3, boxShadow: '0 2px 12px rgba(0,0,0,0.05)', p: 2, border: '1px solid #f0f0f0' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
              <LocalOfferIcon sx={{ color: '#ff6b35', fontSize: 24 }} />
              <Typography variant="h6" sx={{ fontWeight: 800, color: '#222', fontSize: 18 }}>Offers & Benefits</Typography>
            </Box>

            {/* Promo Code Input */}
            <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
              <TextField
                fullWidth
                placeholder="Enter promo code"
                value={coupon}
                onChange={(e) => setCoupon(e.target.value.toUpperCase())}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 2,
                    bgcolor: '#f9f9f9',
                    '& fieldset': { border: '1px solid #e0e0e0' },
                    '&:hover fieldset': { borderColor: '#ff6b35' },
                    '&.Mui-focused fieldset': { borderColor: '#ff6b35' },
                  },
                }}
                InputProps={{
                  style: { fontWeight: 600, fontSize: 15, textTransform: 'uppercase' }
                }}
              />
              <Button
                variant="text"
                onClick={() => handleApplyCoupon(coupon)}
                disabled={!coupon.trim()}
                sx={{
                  color: '#ff6b35',
                  fontWeight: 800,
                  px: 3,
                  '&:hover': { bgcolor: 'rgba(255, 107, 53, 0.04)' },
                  '&:disabled': { color: '#ccc' }
                }}
              >
                APPLY
              </Button>
            </Box>

            {/* Error Message */}
            {couponError && (
              <Box sx={{ p: 1.5, bgcolor: '#ffebee', borderRadius: 2, border: '1px solid #ffcdd2', mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                <Typography variant="body2" sx={{ color: '#d32f2f', fontWeight: 600 }}>
                  ❌ {couponError}
                </Typography>
              </Box>
            )}

            {/* Applied Coupon Display */}
            {appliedCoupon && (
              <Box sx={{
                p: 2,
                bgcolor: '#e8f5e8',
                borderRadius: 2,
                border: '1px dashed #4caf50',
                mb: 2,
                position: 'relative',
                overflow: 'hidden'
              }}>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'relative', zIndex: 1 }}>
                  <Box>
                    <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#2e7d32', display: 'flex', alignItems: 'center', gap: 1 }}>
                      🎉 Coupon Applied!
                    </Typography>
                    <Typography variant="body2" sx={{ color: '#1b5e20', fontWeight: 600, mt: 0.5 }}>
                      You saved <span style={{ fontSize: '1.1em' }}>₹{appliedCoupon.discount}</span> with '{appliedCoupon.code}'
                    </Typography>
                  </Box>
                  <IconButton
                    onClick={() => setAppliedCoupon(null)}
                    size="small"
                    sx={{ color: '#d32f2f', bgcolor: 'rgba(255,255,255,0.5)', '&:hover': { bgcolor: '#fff' } }}
                  >
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </Box>
              </Box>
            )}

            {/* Most Saving Promo Code - Golden Ticket Style */}
            {bestCoupon && !appliedCoupon && (
              <Box sx={{
                p: 2,
                background: 'linear-gradient(135deg, #fff8e1 0%, #ffecb3 100%)',
                borderRadius: 2,
                border: '1px dashed #ffb300',
                position: 'relative',
                overflow: 'hidden',
                mb: 2
              }}>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'relative', zIndex: 1 }}>
                  <Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                      <Box sx={{ bgcolor: '#ffb300', color: '#fff', px: 1, py: 0.2, borderRadius: 1, fontSize: 10, fontWeight: 800 }}>
                        BEST OFFER
                      </Box>
                      <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#f57f17' }}>
                        {bestCoupon.promoCode}
                      </Typography>
                    </Box>
                    <Typography variant="body2" sx={{ color: '#f57f17', fontWeight: 600 }}>
                      Save ₹{bestCoupon.discountValue} {bestCoupon.discountType === 'percentage' ? '%' : ''} on this order
                    </Typography>
                  </Box>
                  <Button
                    variant="contained"
                    onClick={() => handleApplyCoupon(bestCoupon.promoCode)}
                    size="small"
                    sx={{
                      bgcolor: '#ffb300',
                      color: '#fff',
                      fontWeight: 800,
                      boxShadow: 'none',
                      '&:hover': { bgcolor: '#ffa000', boxShadow: 'none' }
                    }}
                  >
                    APPLY
                  </Button>
                </Box>
              </Box>
            )}

            {/* View All Coupons Button */}
            {publicPromos.length > 1 && (
              <Button
                fullWidth
                variant="outlined"
                onClick={() => setShowCouponsModal(true)}
                sx={{
                  borderColor: '#e0e0e0',
                  color: '#666',
                  fontWeight: 700,
                  borderRadius: 2,
                  py: 1,
                  textTransform: 'none',
                  justifyContent: 'space-between',
                  px: 2,
                  '&:hover': {
                    borderColor: '#bdbdbd',
                    bgcolor: '#f5f5f5',
                    color: '#333'
                  }
                }}
                endIcon={<ArrowBackIosNewIcon sx={{ transform: 'rotate(180deg)', fontSize: 14 }} />}
              >
                View all coupons
              </Button>
            )}

            {/* All Coupons Modal */}
            <Dialog
              open={showCouponsModal}
              onClose={() => setShowCouponsModal(false)}
              maxWidth="sm"
              fullWidth
              PaperProps={{
                sx: {
                  bgcolor: '#fff',
                  borderRadius: 3,
                  maxHeight: '80vh'
                }
              }}
            >
              <DialogTitle sx={{
                background: 'linear-gradient(135deg,rgb(0, 76, 255) 0%,rgb(0, 153, 255) 100%)',
                color: 'white',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                gap: 1
              }}>
                <LocalOfferIcon />
                Available Coupons
              </DialogTitle>
              <DialogContent sx={{ p: 3, mt: 2 }}>
                <TextField
                  size="medium"
                  label="Search coupons"
                  value={couponSearch}
                  onChange={e => setCouponSearch(e.target.value)}
                  fullWidth
                  sx={{ mb: 3 }}
                  InputProps={{
                    startAdornment: <SearchIcon sx={{ mr: 1, color: 'text.secondary' }} />
                  }}
                />

                {filteredCoupons.length === 0 ? (
                  <Box sx={{ textAlign: 'center', py: 4 }}>
                    <Typography color="text.secondary" variant="h6">
                      No coupons found
                    </Typography>
                    <Typography color="text.secondary" variant="body2">
                      Try adjusting your search
                    </Typography>
                  </Box>
                ) : (
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    {filteredCoupons.map(promo => (
                      <Card key={promo._id} sx={{
                        border: '2px solid #e0e0e0',
                        borderRadius: 2,
                        p: 2,
                        transition: 'all 0.2s ease-in-out',
                        '&:hover': {
                          borderColor: '#ff6b35',
                          transform: 'translateY(-2px)',
                          boxShadow: 4,
                        }
                      }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <Box sx={{ flex: 1 }}>
                            <Typography variant="h6" sx={{ fontWeight: 800, color: '#1976d2', mb: 0.5 }}>
                              {promo.promoCode}
                            </Typography>
                            <Typography variant="body1" sx={{ color: '#222', fontWeight: 600, mb: 0.5 }}>
                              {promo.discountType === 'flat' ? `Flat ₹${promo.discountValue} off` : `${promo.discountValue}% off`}
                            </Typography>
                            <Typography variant="body2" sx={{ color: '#666', mb: 0.5 }}>
                              {promo.description}
                            </Typography>
                            {promo.minOrder && (
                              <Typography variant="body2" sx={{ color: '#ff6b35', fontWeight: 600 }}>
                                Min order: ₹{promo.minOrder}
                              </Typography>
                            )}
                          </Box>
                          <Button
                            variant="contained"
                            onClick={() => {
                              handleApplyCoupon(promo.promoCode);
                              setShowCouponsModal(false);
                            }}
                            sx={{
                              background: 'linear-gradient(135deg,rgb(0, 76, 255) 0%,rgb(0, 153, 255) 100%)',
                              color: 'white',
                              fontWeight: 700,
                              borderRadius: 2,
                              px: 3,
                              '&:hover': {
                                bgcolor: '#e55a2b',
                                transform: 'translateY(-1px)',
                              },
                              transition: 'all 0.2s ease-in-out'
                            }}
                          >
                            Apply
                          </Button>
                        </Box>
                      </Card>
                    ))}
                  </Box>
                )}
              </DialogContent>
              <DialogActions sx={{ p: 3 }}>
                <Button
                  onClick={() => setShowCouponsModal(false)}
                  sx={{
                    color: '#ff6b35',
                    fontWeight: 600,
                    '&:hover': {
                      bgcolor: 'rgba(255, 107, 53, 0.04)',
                    }
                  }}
                >
                  Close
                </Button>
              </DialogActions>
            </Dialog>
          </Box>

          {/* Delivery & Bill Details */}
          <Box sx={{ mx: { xs: 1, sm: 5 }, mb: 2, bgcolor: '#fff', borderRadius: 3, boxShadow: '0 2px 12px rgba(0,0,0,0.05)', p: 2, border: '1px solid #f0f0f0' }}>
            <Typography variant="h6" sx={{ fontWeight: 800, color: '#222', mb: 2, fontSize: 18 }}>
              Bill Details
            </Typography>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2, bgcolor: '#f9f9f9', p: 1.5, borderRadius: 2 }}>
              <ScheduleIcon sx={{ color: '#1976d2', fontSize: 20 }} />
              <Box>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#222' }}>
                  {isRoomOrder ? 'Room Service in 15-20 mins' : 'Delivery in 30-35 mins'}
                </Typography>
                {selectedAddress ? (
                  <Typography variant="caption" sx={{ color: '#666', display: 'block', lineHeight: 1.2 }}>
                    to {selectedAddress.addressName || 'Home'}
                  </Typography>
                ) : (
                  <Typography variant="caption" sx={{ color: '#f44336', display: 'block' }}>
                    Select address
                  </Typography>
                )}
              </Box>
            </Box>

            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1.5 }}>
              <Typography variant="body2" sx={{ color: '#666', fontWeight: 500 }}>Item Total</Typography>
              <Typography variant="body2" sx={{ fontWeight: 600, color: '#333' }}>₹{Number(cartTotal).toFixed(2)}</Typography>
            </Box>

            {chargesCalculation.packagingCharge > 0 && (
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1.5 }}>
                <Typography variant="body2" sx={{ color: '#666', fontWeight: 500 }}>Packaging Charges</Typography>
                <Typography variant="body2" sx={{ fontWeight: 600, color: '#333' }}>₹{Number(chargesCalculation.packagingCharge).toFixed(2)}</Typography>
              </Box>
            )}

            {chargesCalculation.deliveryCharge > 0 ? (
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1.5 }}>
                <Typography variant="body2" sx={{ color: '#666', fontWeight: 500 }}>
                  {isRoomOrder ? 'Room Service (10%)' : 'Delivery Charges'}
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 600, color: '#333' }}>₹{Number(chargesCalculation.deliveryCharge).toFixed(2)}</Typography>
              </Box>
            ) : (
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1.5 }}>
                <Typography variant="body2" sx={{ color: '#43a047', fontWeight: 600 }}>
                  {isRoomOrder ? 'Room Service (10%)' : 'Delivery Charges'}
                </Typography>
                <Typography variant="body2" sx={{ color: '#43a047', fontWeight: 700 }}>FREE</Typography>
              </Box>
            )}

            {chargesCalculation.gstAmount > 0 && (
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1.5 }}>
                <Typography variant="body2" sx={{ color: '#666', fontWeight: 500 }}>GST</Typography>
                <Typography variant="body2" sx={{ fontWeight: 600, color: '#333' }}>₹{Number(chargesCalculation.gstAmount).toFixed(2)}</Typography>
              </Box>
            )}

            {appliedCoupon && (
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1.5 }}>
                <Typography variant="body2" sx={{ color: '#43a047', fontWeight: 600 }}>
                  Coupon Discount
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 700, color: '#43a047' }}>
                  -₹{Number(appliedCoupon.discount).toFixed(2)}
                </Typography>
              </Box>
            )}

            <Divider sx={{ my: 2, borderStyle: 'dashed' }} />

            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="h6" sx={{ fontWeight: 800, color: '#222', fontSize: 18 }}>To Pay</Typography>
              <Typography variant="h6" sx={{ fontWeight: 800, color: '#222', fontSize: 18 }}>
                ₹{Number(chargesCalculation.grandTotal - (appliedCoupon?.discount || 0)).toFixed(2)}
              </Typography>
            </Box>
          </Box>

          {/* Cancellation Policy */}
          <Box sx={{ mx: { xs: 1, sm: 5 }, bgcolor: '#fff', borderRadius: 1, boxShadow: 2, p: { xs: 1, sm: 2 } }}>
            <Typography variant="subtitle2" sx={{ color: '#888', fontWeight: 700 }}>CANCELLATION POLICY</Typography>
            <Typography variant="body2" sx={{ color: '#888' }}>Help us reduce food waste by avoiding cancellations after placing your order. A 100% cancellation fee will be applied.</Typography>
          </Box>

          {/* Sticky Bottom Payment Bar */}
          <Box sx={{
            position: 'fixed',
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 1200,
            bgcolor: '#fff',
            boxShadow: '0 -4px 16px rgba(0,0,0,0.08)',
            px: 2,
            py: 2,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '1px solid #f0f0f0'
          }}>
            <Box>
              <Typography variant="caption" sx={{ color: '#666', fontWeight: 600, display: 'block', mb: 0.5 }}>
                TOTAL
              </Typography>
              <Typography variant="h6" sx={{ fontWeight: 800, color: '#222', lineHeight: 1 }}>
                ₹{Number(chargesCalculation.grandTotal - (appliedCoupon?.discount || 0)).toFixed(2)}
              </Typography>
              {!restaurantStatus.available && (
                <Typography variant="caption" sx={{ color: '#d32f2f', fontWeight: 600, mt: 0.5, display: 'block' }}>
                  Currently Unavailable
                </Typography>
              )}
            </Box>

            <Button
              variant="contained"
              onClick={() => placeOrder()}
              disabled={cartItems.length === 0 || (!isRoomOrder && !selectedAddress) || !restaurantStatus.available}
              sx={{
                background: 'linear-gradient(135deg,rgb(0, 68, 255) 0%,rgb(0, 170, 255) 100%)',
                color: '#fff',
                fontWeight: 800,
                borderRadius: 3,
                px: 4,
                py: 1.5,
                fontSize: 16,
                textTransform: 'none',
                boxShadow: '0 4px 12px rgba(36, 105, 255, 0.3)',
                minWidth: 180,
                '&:disabled': {
                  background: '#e0e0e0',
                  color: '#999',
                  boxShadow: 'none'
                }
              }}
            >
              Proceed to Pay
            </Button>
          </Box>
        </>
      )}

      {/* Snackbar */}
      <Snackbar open={snackbar.open} autoHideDuration={3000} onClose={() => setSnackbar({ ...snackbar, open: false })}>
        <Alert onClose={() => setSnackbar({ ...snackbar, open: false })} severity={snackbar.severity} sx={{ width: '100%' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default Cart;
