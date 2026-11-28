import api from '../utils/axiosConfig';
import React, { useState, useEffect, useRef } from 'react';
import {
  Box,
  Typography,
  Button,
  Card,
  CardContent,
  TextField,
  Divider,
  Snackbar,
  Alert,
  CircularProgress,
  IconButton,

  FormControl,
  FormLabel,
  RadioGroup,
  FormControlLabel,
  Radio,
  Chip
} from '@mui/material';
import {
  Payment as PaymentIcon,
  CreditCard as CreditCardIcon,
  AccountBalance as BankIcon,
  PhoneAndroid as UpiIcon,
  ArrowBack as BackIcon,
  Receipt as ReceiptIcon,
  Security as SecurityIcon
} from '@mui/icons-material';
import { useNavigate, useLocation } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { clearCart } from '../ReduxWork/CartSlice';
import { API_BASE_URL, RAZORPAY_CONFIG } from '../config';
import axios from '../utils/axiosConfig';

const RazorpayPayment = ({ onPaymentSuccess, onPaymentFailure }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const [loading, setLoading] = useState(false);
  const [paymentInProgress, setPaymentInProgress] = useState(false);
  const [paymentCancelled, setPaymentCancelled] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('razorpay');
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });

  // Use ref to track payment state to avoid closure issues
  const paymentStateRef = useRef({
    inProgress: false,
    cancelled: false
  });

  // Get orderData from navigation state
  const orderData = location.state?.orderData;

  // Add default values and null checks
  const safeOrderData = orderData || {
    _id: 'ORDER123',
    totalAmount: 0,
    orderItems: [],
    customerName: 'Customer',
    customerEmail: '',
    customerPhone: '',
    customerId: ''
  };

  // Auto-select Razorpay if order amount is above 1000 and cash is currently selected
  useEffect(() => {
    if (safeOrderData.totalAmount > 1000 && paymentMethod === 'cash') {
      setPaymentMethod('razorpay');
      setSnackbar({
        open: true,
        message: 'Sorry, cash on delivery is only available for orders up to ₹1000. Please choose an online payment method for higher amounts. Thank you for understanding!',
        severity: 'info'
      });
    }
  }, [safeOrderData.totalAmount, paymentMethod]);

  // Debug: Log order data
  console.log('🔍 Order Data Debug:', {
    hasOrderData: !!orderData,
    orderData: orderData,
    safeOrderData: safeOrderData,
    totalAmount: safeOrderData.totalAmount,
    totalAmountType: typeof safeOrderData.totalAmount
  });

  // Redirect if no order data
  useEffect(() => {
    if (!orderData) {
      setSnackbar({
        open: true,
        message: 'No order data found. Redirecting to cart...',
        severity: 'error'
      });
      setTimeout(() => navigate('/Cart'), 2000);
    }
  }, [orderData, navigate]);

  // Cleanup effect to reset payment state on unmount
  useEffect(() => {
    return () => {
      // Reset payment state when component unmounts
      setPaymentInProgress(false);
      setLoading(false);
      setPaymentCancelled(false);
      paymentStateRef.current = {
        inProgress: false,
        cancelled: false
      };
    };
  }, []);

  // Initialize Razorpay
  useEffect(() => {
    const loadRazorpayScript = async () => {
      try {
        // Check if script is already loaded
        if (window.Razorpay) {
          console.log('✅ Razorpay SDK already loaded');
          return;
        }

        console.log('🔄 Loading Razorpay SDK...');

        // Create script element
        const script = document.createElement('script');
        script.src = 'https://checkout.razorpay.com/v1/checkout.js';
        script.async = true;

        // Add error handling
        script.onerror = () => {
          console.error('❌ Failed to load Razorpay SDK');
          setSnackbar({
            open: true,
            message: 'Failed to load payment service. Please check your internet connection and try again.',
            severity: 'error'
          });
        };

        // Add load success handler
        script.onload = () => {
          console.log('✅ Razorpay SDK loaded successfully');
        };

        document.body.appendChild(script);

        return () => {
          // Cleanup function
          const existingScript = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
          if (existingScript) {
            document.body.removeChild(existingScript);
          }
        };
      } catch (error) {
        console.error('❌ Error loading Razorpay script:', error);
        setSnackbar({
          open: true,
          message: 'Failed to initialize payment service. Please refresh the page and try again.',
          severity: 'error'
        });
      }
    };

    loadRazorpayScript();
  }, []);

  // Show loading if no order data
  if (!orderData) {
    return (
      <Box sx={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '100vh',
        flexDirection: 'column',
        gap: 2
      }}>
        <CircularProgress size={60} />
        <Typography variant="h6" color="text.secondary">
          Loading order details...
        </Typography>
      </Box>
    );
  }

  const handleSnackbarClose = () => {
    setSnackbar(prev => ({ ...prev, open: false }));
  };

  // Create actual order in database after successful payment
  const createOrderInDatabase = async (paymentDetails) => {
    try {
      // Debug: Log current payment state
      console.log('🔍 Payment state check:', {
        paymentInProgress,
        paymentCancelled,
        paymentStateRef: paymentStateRef.current,
        paymentMethod: paymentDetails.method
      });

      // Use ref to check payment state to avoid closure issues
      if (!paymentStateRef.current.inProgress && paymentDetails.method === 'Razorpay') {
        console.log('⚠️ Payment not in progress, preventing order creation');
        throw new Error('Payment was cancelled or not in progress');
      }

      // Additional check: if payment was cancelled, don't create order
      if (paymentStateRef.current.cancelled || paymentCancelled) {
        console.log('⚠️ Payment was cancelled, preventing order creation');
        throw new Error('Payment was cancelled');
      }

      console.log('🔍 Creating order in database with payment details:', paymentDetails);
      console.log('🔍 Safe order data:', safeOrderData);

      const orderData = {
        ...safeOrderData,
        paymentMethod: paymentDetails.method,
        paymentStatus: 'completed',
        paymentDetails: {
          paymentId: paymentDetails.paymentId,
          orderId: paymentDetails.orderId,
          method: paymentDetails.method,
          timestamp: paymentDetails.timestamp
        }
      };

      console.log('📤 Sending order data to backend:', orderData);
      console.log('📤 Order data validation:', {
        hasCustomerId: !!orderData.customerId,
        customerIdType: typeof orderData.customerId,
        hasOrderItems: !!orderData.orderItems,
        orderItemsLength: orderData.orderItems?.length,
        hasTotalAmount: !!orderData.totalAmount,
        totalAmountType: typeof orderData.totalAmount,
        hasPaymentMethod: !!orderData.paymentMethod,
        paymentMethod: orderData.paymentMethod
      });

      const response = await api.post(`${API_BASE_URL}/addorder`, orderData);

      console.log('✅ Order created successfully:', response.data);
      return response.data;
    } catch (error) {
      console.error('❌ Error creating order in database:', error);
      console.error('❌ Error response:', error.response?.data);
      console.error('❌ Error status:', error.response?.status);

      // Check for session expiration
      if (error.response?.status === 401) {
        setSnackbar({
          open: true,
          message: error.response.data.message || 'Session expired. Please log in again.',
          severity: 'error'
        });
        localStorage.removeItem('roomSession');
        setTimeout(() => {
          window.location.href = '/room-order';
        }, 2000);
        throw new Error('Session expired');
      }

      // Check for outlet closed error
      if (error.response?.status === 403 && error.response?.data?.message?.toLowerCase().includes('closed')) {
        setSnackbar({
          open: true,
          message: error.response.data.message || 'Outlet is currently unserviceable.',
          severity: 'error'
        });
        setTimeout(() => navigate('/'), 2000);
        throw new Error(error.response.data.message || 'Outlet is currently unserviceable.');
      }
      throw new Error('Failed to create order');
    }
  };

  const createRazorpayOrder = async () => {
    try {
      setLoading(true);

      // Validate order data
      if (!safeOrderData.totalAmount || isNaN(safeOrderData.totalAmount) || safeOrderData.totalAmount <= 0) {
        setSnackbar({
          open: true,
          message: 'Invalid order amount. Please check your cart and try again.',
          severity: 'error'
        });
        setLoading(false);
        throw new Error('Invalid order amount');
      }

      const amountInPaise = Math.round(Number(safeOrderData.totalAmount) * 100);

      console.log('Creating Razorpay order with data:', {
        amount: amountInPaise,
        currency: 'INR',
        receipt: `order_${Date.now()}`,
        notes: {
          orderId: safeOrderData._id,
          customerId: safeOrderData.customerId,
          customerName: safeOrderData.customerName || 'Customer'
        }
      });

      // Create order on your backend
      const response = await api.post(`${API_BASE_URL}/payments/create-order`, {
        amount: amountInPaise, // Razorpay expects amount in paise
        currency: 'INR',
        receipt: `order_${Date.now()}`,
        notes: {
          orderId: safeOrderData._id,
          customerId: safeOrderData.customerId,
          customerName: safeOrderData.customerName || 'Customer'
        }
      });

      console.log('Razorpay order response:', response.data);
      return response.data;
    } catch (error) {
      console.error('Error creating Razorpay order:', error);
      if (error.response?.data) {
        console.error('Server error details:', error.response.data);
      }
      throw new Error('Failed to create payment order');
    } finally {
      setLoading(false);
    }
  };

  const handleRazorpayPayment = async () => {
    // Prevent multiple payment attempts
    if (paymentInProgress) {
      console.log('⚠️ Payment already in progress, ignoring duplicate request');
      return;
    }

    try {
      setLoading(true);
      setPaymentInProgress(true);
      setPaymentCancelled(false); // Reset cancelled flag for new payment

      // Update ref to track payment state
      paymentStateRef.current = {
        inProgress: true,
        cancelled: false
      };

      // Set a timeout to reset payment state if something goes wrong
      const paymentTimeout = setTimeout(() => {
        console.log('⏰ Payment timeout - resetting state');
        setPaymentInProgress(false);
        setLoading(false);
        setPaymentCancelled(false);
        paymentStateRef.current = {
          inProgress: false,
          cancelled: false
        };
        setSnackbar({
          open: true,
          message: 'Payment timeout. Please try again.',
          severity: 'warning'
        });
      }, 300000); // 5 minutes timeout

      // Create Razorpay order
      const razorpayOrder = await createRazorpayOrder();

      // Configure Razorpay options for real payment
      const options = {
        key: RAZORPAY_CONFIG.key_id,
        amount: razorpayOrder.order.amount,
        currency: razorpayOrder.order.currency,
        name: RAZORPAY_CONFIG.name,
        description: RAZORPAY_CONFIG.description,
        order_id: razorpayOrder.order.id,
        handler: async (response) => {
          try {
            // Check if payment was cancelled using ref
            if (paymentStateRef.current.cancelled) {
              console.log('⚠️ Payment was cancelled, ignoring handler call');
              return;
            }

            // Additional check: if payment was cancelled, don't proceed
            if (paymentCancelled) {
              console.log('⚠️ Payment was cancelled (state check), ignoring handler call');
              return;
            }

            // Clear timeout since payment is proceeding
            clearTimeout(paymentTimeout);

            // Debug log: print payload being sent to backend
            console.log('Verifying payment with:', {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              orderId: safeOrderData._id
            });

            // Check if we have valid payment data
            if (!response.razorpay_payment_id || !response.razorpay_order_id || !response.razorpay_signature) {
              console.error('❌ Invalid payment response data');
              throw new Error('Invalid payment response - payment may have been cancelled');
            }

            // Additional validation: check if payment IDs are not empty strings
            if (response.razorpay_payment_id.trim() === '' || response.razorpay_order_id.trim() === '' || response.razorpay_signature.trim() === '') {
              console.error('❌ Empty payment response data');
              throw new Error('Invalid payment response - empty payment data received');
            }

            // Additional validation: check for common failure indicators in response
            if (response.error_code || response.error_description || response.error_source) {
              console.error('❌ Payment failed - error indicators found:', {
                error_code: response.error_code,
                error_description: response.error_description,
                error_source: response.error_source
              });
              throw new Error(`Payment failed: ${response.error_description || 'Unknown error'}`);
            }

            // Verify payment on backend
            console.log('🔍 Sending payment verification request to backend...');
            const verificationResponse = await api.post(`${API_BASE_URL}/payments/verify`, {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              orderId: safeOrderData._id
            });

            console.log('🔍 Payment verification response:', verificationResponse.data);
            console.log('🔍 Verification response details:', {
              success: verificationResponse.data.success,
              successType: typeof verificationResponse.data.success,
              message: verificationResponse.data.message,
              paymentStatus: verificationResponse.data.paymentStatus,
              verified: verificationResponse.data.verified
            });

            // Validate verification response structure
            if (!verificationResponse.data || typeof verificationResponse.data.success !== 'boolean') {
              console.error('❌ Invalid verification response structure:', verificationResponse.data);
              throw new Error('Invalid payment verification response from server');
            }

            if (verificationResponse.data.success) {
              console.log('✅ Payment verification successful, creating order...');
              console.log('🔍 Payment verification details:', {
                paymentStatus: verificationResponse.data.paymentStatus,
                verified: verificationResponse.data.verified,
                paymentMethod: verificationResponse.data.paymentMethod,
                amount: verificationResponse.data.amount
              });
              console.log('🔍 Payment state before order creation:', { paymentInProgress, paymentCancelled });

              // Final check: if payment was cancelled, don't create order
              if (paymentStateRef.current.cancelled || paymentCancelled) {
                console.log('⚠️ Payment was cancelled after verification, preventing order creation');
                setSnackbar({
                  open: true,
                  message: 'Payment was cancelled. No order will be created.',
                  severity: 'info'
                });
                return;
              }



              setSnackbar({
                open: true,
                message: 'Payment successful! Creating order...',
                severity: 'success'
              });

              // Create actual order in database after successful payment
              try {
                const orderResult = await createOrderInDatabase({
                  paymentId: response.razorpay_payment_id,
                  orderId: response.razorpay_order_id,
                  method: 'Razorpay',
                  timestamp: new Date().toISOString()
                });

                console.log('✅ Order created successfully:', orderResult._id);

                setSnackbar({
                  open: true,
                  message: 'Order placed successfully!',
                  severity: 'success'
                });

                // Call success callback
                if (onPaymentSuccess) {
                  onPaymentSuccess({ ...verificationResponse.data, orderId: orderResult._id });
                }

                // Clear cart
                dispatch(clearCart());

                // Reset payment state after successful order creation
                console.log('🔄 Resetting payment state after successful order creation');
                setPaymentInProgress(false);
                setPaymentCancelled(false);
                paymentStateRef.current = {
                  inProgress: false,
                  cancelled: false
                };

                // Navigate to success page with order data
                navigate('/order-success', {
                  state: {
                    orderData: {
                      ...safeOrderData,
                      _id: orderResult._id,
                      paymentMethod: 'Razorpay',
                      paymentStatus: 'completed',
                      paymentDetails: {
                        paymentId: response.razorpay_payment_id,
                        orderId: response.razorpay_order_id,
                        method: 'Razorpay',
                        timestamp: new Date().toISOString()
                      }
                    }
                  }
                });
              } catch (orderError) {
                console.error('❌ Error creating order:', orderError);
                console.log('🔍 Payment state when order creation failed:', { paymentInProgress, paymentCancelled });

                // Reset payment state since order creation failed
                setPaymentInProgress(false);
                paymentStateRef.current = {
                  inProgress: false,
                  cancelled: false
                };

                setSnackbar({
                  open: true,
                  message: 'Payment successful but order creation failed. Please contact support.',
                  severity: 'warning'
                });

                // Call failure callback since the overall process failed
                if (onPaymentFailure) {
                  onPaymentFailure(new Error('Order creation failed after successful payment'));
                }

                // Navigate to fail page with error details
                navigate('/order-fail', {
                  state: {
                    errorMessage: 'Payment was successful but we could not create your order. Please contact support.',
                    orderData: safeOrderData
                  }
                });
              }
            } else {
              console.error('❌ Payment verification failed:', verificationResponse.data);
              throw new Error(verificationResponse.data.message || 'Payment verification failed');
            }
          } catch (error) {
            console.error('❌ Payment verification error:', error);

            // Reset payment state
            setPaymentInProgress(false);
            paymentStateRef.current = {
              inProgress: false,
              cancelled: false
            };

            // Determine the appropriate error message
            let errorMessage = 'Payment failed';
            let severity = 'error';

            if (error.message.includes('cancelled')) {
              errorMessage = 'Payment was cancelled';
              severity = 'info';
            } else if (error.message.includes('verification failed')) {
              errorMessage = 'Payment verification failed - please try again';
              severity = 'error';
            } else if (error.message.includes('timeout')) {
              errorMessage = 'Payment timeout - please try again';
              severity = 'warning';
            } else if (error.response?.data?.message) {
              errorMessage = error.response.data.message;
              severity = 'error';
            }

            setSnackbar({
              open: true,
              message: errorMessage,
              severity: severity
            });

            if (onPaymentFailure) {
              onPaymentFailure(error);
            }

            // Navigate to fail page for payment failures (but not cancellations)
            if (severity === 'error') {
              navigate('/order-fail', {
                state: {
                  errorMessage: errorMessage,
                  orderData: safeOrderData
                }
              });
            }
          }
        },
        prefill: {
          name: safeOrderData.customerName || 'Customer',
          email: safeOrderData.customerEmail || '',
          contact: safeOrderData.customerPhone || ''
        },
        theme: RAZORPAY_CONFIG.theme,
        modal: {
          ondismiss: () => {
            console.log('🔄 Payment modal dismissed - user cancelled payment');
            console.log('🔍 Setting cancellation flags...');

            clearTimeout(paymentTimeout);
            setLoading(false);
            setPaymentInProgress(false);
            setPaymentCancelled(true);

            // Update ref to track cancellation
            paymentStateRef.current = {
              inProgress: false,
              cancelled: true
            };

            console.log('🔍 Cancellation flags set:', {
              paymentCancelled: true,
              paymentStateRef: paymentStateRef.current
            });

            // Show cancellation message
            setSnackbar({
              open: true,
              message: 'Payment was cancelled. You can try again or choose a different payment method.',
              severity: 'info'
            });

            // Call failure callback to handle cancellation
            if (onPaymentFailure) {
              onPaymentFailure(new Error('Payment cancelled by user'));
            }
          }
        },
        // Add additional options to handle common issues
        config: {
          display: {
            blocks: {
              banks: {
                name: "Pay using UPI",
                instruments: [
                  {
                    method: "upi"
                  }
                ]
              },
              cards: {
                name: "Pay using Cards",
                instruments: [
                  {
                    method: "card"
                  }
                ]
              }
            },
            sequence: ["block.banks", "block.cards"],
            preferences: {
              show_default_blocks: false
            }
          }
        }
      };

      // Initialize Razorpay with error handling
      try {
        if (!window.Razorpay) {
          throw new Error('Razorpay SDK not loaded. Please check your internet connection and try again.');
        }

        const rzp = new window.Razorpay(options);
        rzp.open();
      } catch (razorpayError) {
        console.error('Razorpay initialization error:', razorpayError);
        clearTimeout(paymentTimeout);
        setSnackbar({
          open: true,
          message: razorpayError.message || 'Failed to initialize payment. Please try again.',
          severity: 'error'
        });
        setLoading(false);
        setPaymentInProgress(false);
        setPaymentCancelled(false);
        paymentStateRef.current = {
          inProgress: false,
          cancelled: false
        };

        // Navigate to fail page for initialization errors
        navigate('/order-fail', {
          state: {
            errorMessage: razorpayError.message || 'Failed to initialize payment. Please try again.',
            orderData: safeOrderData
          }
        });
      }

    } catch (error) {
      console.error('Payment error:', error);
      setSnackbar({
        open: true,
        message: error.message || 'Payment failed',
        severity: 'error'
      });

      if (onPaymentFailure) {
        onPaymentFailure(error);
      }

      // Navigate to fail page for general payment errors
      navigate('/order-fail', {
        state: {
          errorMessage: error.message || 'Payment failed. Please try again.',
          orderData: safeOrderData
        }
      });
    } finally {
      setLoading(false);
      // Don't reset paymentInProgress here as it might interfere with successful payments
      // Only reset it in specific error cases
    }
  };

  const handleCashPayment = async () => {
    try {
      setLoading(true);

      // Create order in database for cash payment
      const orderResult = await createOrderInDatabase({
        paymentId: null,
        orderId: null,
        method: 'Cash',
        timestamp: new Date().toISOString()
      });

      setSnackbar({
        open: true,
        message: 'Order placed successfully! Pay on delivery.',
        severity: 'success'
      });

      // Navigate to success page
      navigate('/order-success', {
        state: {
          orderData: {
            ...safeOrderData,
            _id: orderResult._id,
            paymentMethod: 'Cash',
            paymentStatus: 'pending'
          }
        }
      });

      // Clear cart
      dispatch(clearCart());

    } catch (error) {
      console.error('Cash payment error:', error);

      // If the error is about the outlet being closed, it's already handled in createOrderInDatabase
      if (error.message?.toLowerCase().includes('closed') || error.message?.toLowerCase().includes('unserviceable')) {
        return;
      }

      setSnackbar({
        open: true,
        message: 'Failed to place order',
        severity: 'error'
      });

      // Navigate to fail page for cash payment errors
      navigate('/order-fail', {
        state: {
          errorMessage: 'Failed to place order. Please try again.',
          orderData: safeOrderData
        }
      });
    } finally {
      setLoading(false);
    }
  };

  const handlePayment = () => {
    // Additional safety check for cash payment
    if (paymentMethod === 'cash' && safeOrderData.totalAmount > 1000) {
      setSnackbar({
        open: true,
        message: 'Sorry, cash on delivery is only available for orders up to ₹1000. Please choose an online payment method for higher amounts. Thank you for understanding!',
        severity: 'info'
      });
      return;
    }

    if (paymentMethod === 'razorpay') {
      handleRazorpayPayment();
    } else if (paymentMethod === 'cash') {
      handleCashPayment();
    }
  };



  return (
    <Box sx={{ bgcolor: '#f7fafd', minHeight: '100vh', pb: 10 }}>
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', px: { xs: 2, sm: 5 }, pt: 2, pb: 1 }}>
        <IconButton onClick={() => navigate(-1)} sx={{ color: 'primary.main', mr: 2 }}>
          <BackIcon />
        </IconButton>
        <Typography variant="h5" sx={{ fontWeight: 700, color: 'primary.main' }}>
          Payment
        </Typography>
      </Box>

      {/* Order Summary */}
      <Box sx={{ mx: { xs: 2, sm: 5 }, mb: 3 }}>
        <Card sx={{ borderRadius: 2, boxShadow: 2 }}>
          <CardContent>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
              <ReceiptIcon sx={{ color: 'primary.main' }} />
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Order Summary
              </Typography>
            </Box>

            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>

            </Box>

            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
              <Typography variant="body1">Items</Typography>
              <Typography variant="body1" sx={{ fontWeight: 600 }}>
                {safeOrderData.orderItems?.length || 0} items
              </Typography>
            </Box>

            <Divider sx={{ my: 2 }} />

            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Total Amount
              </Typography>
              <Typography variant="h6" sx={{ fontWeight: 700, color: 'primary.main' }}>
                ₹{Number(safeOrderData.totalAmount).toFixed(2)}
              </Typography>
            </Box>
          </CardContent>
        </Card>
      </Box>

      {/* Payment Methods */}
      <Box sx={{ mx: { xs: 2, sm: 5 }, mb: 3 }}>
        <Card sx={{ borderRadius: 2, boxShadow: 2 }}>
          <CardContent>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 3 }}>
              <PaymentIcon sx={{ color: 'primary.main' }} />
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Choose Payment Method
              </Typography>
            </Box>

            <FormControl component="fieldset" fullWidth>
              <RadioGroup
                value={paymentMethod}
                onChange={(e) => {
                  const newMethod = e.target.value;
                  if (newMethod === 'cash' && safeOrderData.totalAmount > 1000) {
                    setSnackbar({
                      open: true,
                      message: 'Sorry, cash on delivery is only available for orders up to ₹1000. Please choose an online payment method for higher amounts. Thank you for understanding!',
                      severity: 'info'
                    });
                    return;
                  }
                  setPaymentMethod(newMethod);
                }}
              >
                <Card sx={{
                  mb: 2,
                  border: paymentMethod === 'razorpay' ? '2px solid #1976d2' : '1px solid #e0e0e0',
                  bgcolor: paymentMethod === 'razorpay' ? '#f3f8ff' : 'white',
                  transition: 'all 0.2s ease-in-out'
                }}>
                  <CardContent>
                    <FormControlLabel
                      value="razorpay"
                      control={<Radio color="primary" />}
                      label={
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                          <CreditCardIcon sx={{ color: '#1976d2' }} />
                          <Box>
                            <Typography variant="h6" sx={{ fontWeight: 600 }}>
                              Online Payment
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              Pay securely with cards, UPI, or net banking
                            </Typography>
                            <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
                              <Chip label="Cards" size="small" />
                              <Chip label="UPI" size="small" />
                              <Chip label="Net Banking" size="small" />
                            </Box>
                          </Box>
                        </Box>
                      }
                    />
                  </CardContent>
                </Card>

                <Card sx={{
                  border: paymentMethod === 'cash' ? '2px solid #1976d2' : '1px solid #e0e0e0',
                  bgcolor: paymentMethod === 'cash' ? '#f3f8ff' : safeOrderData.totalAmount > 1000 ? '#f5f5f5' : 'white',
                  transition: 'all 0.2s ease-in-out',
                  opacity: safeOrderData.totalAmount > 1000 ? 0.6 : 1,
                  position: 'relative'
                }}>
                  {safeOrderData.totalAmount > 1000 && (
                    <Box sx={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      bottom: 0,
                      bgcolor: 'rgba(0,0,0,0.1)',
                      zIndex: 1,
                      borderRadius: 1
                    }} />
                  )}
                  <CardContent>
                    <FormControlLabel
                      value="cash"
                      control={<Radio color="primary" disabled={safeOrderData.totalAmount > 1000} />}
                      disabled={safeOrderData.totalAmount > 1000}
                      label={
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                          <BankIcon sx={{ color: safeOrderData.totalAmount > 1000 ? '#ccc' : '#1976d2' }} />
                          <Box>
                            <Typography variant="h6" sx={{
                              fontWeight: 600,
                              color: safeOrderData.totalAmount > 1000 ? '#999' : 'inherit'
                            }}>
                              {safeOrderData.orderType === 'room' ? 'Pay at Reception' : 'Cash on Delivery'}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              {safeOrderData.totalAmount > 1000
                                ? 'Cash payment is only available for orders up to ₹1000.'
                                : safeOrderData.orderType === 'room' ? 'Pay with cash at the reception' : 'Pay with cash when your order arrives'
                              }
                            </Typography>
                            {safeOrderData.totalAmount > 1000 && (
                              <Typography variant="caption" sx={{ color: '#f44336', fontWeight: 600, mt: 0.5 }}>
                                Order amount: ₹{Number(safeOrderData.totalAmount).toFixed(2)} exceeds ₹1000 limit
                              </Typography>
                            )}
                          </Box>
                        </Box>
                      }
                    />
                  </CardContent>
                </Card>
              </RadioGroup>
            </FormControl>
          </CardContent>
        </Card>
      </Box>

      {/* Security Notice */}
      <Box sx={{ mx: { xs: 2, sm: 5 }, mb: 3 }}>
        <Card sx={{ bgcolor: '#e8f5e8', borderRadius: 2 }}>
          <CardContent>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <SecurityIcon sx={{ color: '#4caf50' }} />
              <Typography variant="body2" sx={{ color: '#2e7d32', fontWeight: 600 }}>
                Your payment information is secure and encrypted
              </Typography>
            </Box>
          </CardContent>
        </Card>
      </Box>

      {/* Payment Button */}
      <Box sx={{ mx: { xs: 2, sm: 5 }, mb: 3 }}>
        <Button
          variant="contained"
          fullWidth
          size="large"
          onClick={handlePayment}
          disabled={loading || paymentInProgress}
          sx={{
            background: 'linear-gradient(135deg,rgb(0, 76, 255) 0%,rgb(0, 153, 255) 100%)',
            color: 'white',
            fontWeight: 700,
            borderRadius: 2,
            py: 2,
            fontSize: 18,
            '&:hover': {
              bgcolor: 'primary.dark',
              transform: 'translateY(-1px)',
            },
            '&:disabled': {
              bgcolor: '#ccc',
            },
            transition: 'all 0.2s ease-in-out'
          }}
          startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <PaymentIcon />}
        >
          {loading ? 'Processing...' : paymentInProgress ? 'Payment in Progress...' : `Pay ₹${Number(safeOrderData.totalAmount).toFixed(2)}`}
        </Button>
      </Box>



      {/* Snackbar */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={handleSnackbarClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert onClose={handleSnackbarClose} severity={snackbar.severity} sx={{ width: '100%' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default RazorpayPayment;
