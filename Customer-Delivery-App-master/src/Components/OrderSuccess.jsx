import React, { useEffect, useState } from 'react';
import { 
  Box, 
  Typography, 
  Button, 
  Card, 
  CardContent, 
  Chip,
  Divider,
  Stack,
  Paper
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import HomeIcon from '@mui/icons-material/Home';
import ReceiptIcon from '@mui/icons-material/Receipt';
import { useNavigate, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import OrderTracking from './OrderTracking';
import { useSocket } from '../context/SocketContext';

const OrderSuccess = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const orderData = location.state?.orderData;
  const [orderNumber, setOrderNumber] = useState('');
  const [estimatedTime, setEstimatedTime] = useState('');
  
  // Socket context for real-time updates
  const { orderUpdates } = useSocket();

  useEffect(() => {
    // Use actual order ID from database if available, otherwise generate a fallback
    if (orderData?._id) {
      // Use the actual order ID from MongoDB
      const orderId = orderData._id;
      // Create a user-friendly order number: ORD + last 5 characters of _id
      const orderNumberFromId = `ORD${orderId.slice(-5).toUpperCase()}`;
      setOrderNumber(orderNumberFromId);
    } else {
      // Fallback: Generate a timestamp-based order number
      const timestamp = Date.now().toString().slice(-6);
      const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
      setOrderNumber(`ORD${timestamp}${random}`);
    }

    // Set estimated delivery time (30-45 minutes from now)
    const now = new Date();
    const estimatedMinutes = 30 + Math.floor(Math.random() * 15);
    const estimatedTime = new Date(now.getTime() + estimatedMinutes * 60000);
    setEstimatedTime(estimatedTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
  }, [orderData]);

  // Handle real-time order status updates
  const handleOrderStatusUpdate = (update) => {
    // Update the order data with real-time updates
    if (orderData && orderData._id === update.orderId) {
      Object.assign(orderData, {
        OrderStatus: update.status,
        estimatedDeliveryTime: update.estimatedDeliveryTime
      });
    }
  };

  const handleTrackOrder = () => {
    navigate('/Orders');
  };

  const handleBackToHome = () => {
    navigate('/');
  };

  const handleViewReceipt = () => {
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
          .payment-details {
            margin-top: 15px;
            padding: 15px;
            background: #e3f7ff;
            border-radius: 8px;
            border: 2px solid #1976d2;
          }
          .payment-details h4 {
            margin: 0 0 10px 0;
            color: #1976d2;
            font-size: 16px;
          }
          .payment-id, .razorpay-order-id, .database-order-id {
            margin-bottom: 8px;
            padding: 8px;
            background: white;
            border-radius: 4px;
            border: 1px solid #1976d2;
          }
          .payment-id-label, .razorpay-order-id-label, .database-order-id-label {
            font-weight: 600;
            color: #555;
            font-size: 12px;
            margin-bottom: 4px;
          }
          .payment-id-value, .razorpay-order-id-value, .database-order-id-value {
            font-family: monospace;
            font-size: 11px;
            color: #1976d2;
            word-break: break-all;
            line-height: 1.3;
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
          @media (max-width: 600px) {
            .info-row {
              flex-direction: column;
              align-items: flex-start;
              margin-bottom: 12px;
            }
            .info-label {
              margin-bottom: 4px;
              font-size: 12px;
            }
            .info-value {
              font-size: 14px;
              word-break: break-all;
            }
            .payment-details {
              margin-top: 10px;
              padding: 10px;
            }
            .payment-id, .razorpay-order-id, .database-order-id {
              padding: 6px;
            }
            .payment-id-value, .razorpay-order-id-value, .database-order-id-value {
              font-size: 10px;
            }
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
            <span class="info-value">${new Date(orderData?.OrderDate || new Date()).toLocaleString()}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Order Status:</span>
            <span class="info-value">${orderData?.OrderStatus?.toUpperCase() || 'PLACED'}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Payment Method:</span>
            <span class="info-value">${orderData?.paymentMethod || 'Cash'}</span>
          </div>
          ${orderData?.paymentMethod === 'Razorpay' && orderData?.paymentDetails ? `
            <div class="info-row">
              <span class="info-label">Payment ID:</span>
              <span class="info-value" style="word-break: break-all; font-family: monospace; font-size: 12px;">${orderData.paymentDetails.paymentId || 'N/A'}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Razorpay Order ID:</span>
              <span class="info-value" style="word-break: break-all; font-family: monospace; font-size: 12px;">${orderData.paymentDetails.orderId || 'N/A'}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Database Order ID:</span>
              <span class="info-value" style="word-break: break-all; font-family: monospace; font-size: 12px;">${orderData._id || 'N/A'}</span>
            </div>
          ` : ''}
        </div>

        ${orderData?.paymentMethod === 'Razorpay' && orderData?.paymentDetails ? `
          <div class="payment-details">
            <h4>💳 Payment Details</h4>
            <div class="payment-id">
              <div class="payment-id-label">Payment ID:</div>
              <div class="payment-id-value">${orderData.paymentDetails.paymentId || 'N/A'}</div>
            </div>
            <div class="razorpay-order-id">
              <div class="razorpay-order-id-label">Razorpay Order ID:</div>
              <div class="razorpay-order-id-value">${orderData.paymentDetails.orderId || 'N/A'}</div>
            </div>
         
          </div>
        ` : ''}

        <div class="customer-info">
          <div class="info-row">
            <span class="info-label">Customer Name:</span>
            <span class="info-value">${orderData?.customerId?.CustomerName || 'Customer'}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Contact Number:</span>
            <span class="info-value">${orderData?.customerId?.CustomerMob || 'N/A'}</span>
          </div>
          <div class="info-row">
            <span class="info-label">${orderData?.orderType === 'room' ? 'Estimated Service:' : 'Estimated Delivery:'}</span>
            <span class="info-value">By ${estimatedTime}</span>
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
            ${orderData?.orderItems?.map(item => `
              <tr>
                <td>${item.quantity}</td>
                <td>${item.dishId?.DishName || 'Unknown Dish'}</td>
                <td>₹${Number(item.price || item.dishId?.DishPrice || 0).toFixed(2)}</td>
                <td>₹${Number(item.quantity * (item.price || item.dishId?.DishPrice || 0)).toFixed(2)}</td>
              </tr>
            `).join('') || '<tr><td colspan="4">No items</td></tr>'}
          </tbody>
        </table>

        ${orderData?.specialInstructions ? `
          <div class="special-instructions">
            <h4>📝 Special Instructions</h4>
            <p><strong>"${orderData.specialInstructions}"</strong></p>
          </div>
        ` : ''}

        <div class="total-section">
          <div class="total-row">
            <span>Subtotal:</span>
            <span>₹${Number(orderData?.totalAmount || 0).toFixed(2)}</span>
          </div>
          ${orderData?.orderType !== 'room' ? `
          <div class="total-row">
            <span>Packaging Charges:</span>
            <span>₹${Number(orderData?.packagingCharges || 0).toFixed(2)}</span>
          </div>
          ` : ''}
          <div class="total-row">
            <span>${orderData?.orderType === 'room' ? 'Room Service (10%):' : 'Delivery Charges:'}</span>
            <span>₹${Number(orderData?.deliveryCharges || 0).toFixed(2)}</span>
          </div>
          ${orderData?.appliedCoupon ? `
            <div class="total-row" style="color: #4caf50;">
              <span>Discount (${orderData.appliedCoupon.code}):</span>
              <span>-₹${Number(orderData.appliedCoupon.discount || 0).toFixed(2)}</span>
            </div>
          ` : ''}
          <div class="total-row final-total">
            <span>Total Amount:</span>
            <span>₹${Number(orderData?.totalAmount || 0).toFixed(2)}</span>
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

  return (
    <Box sx={{ 
      minHeight: '100vh', 
      bgcolor: '#f7fafd',
      py: 4,
      px: { xs: 2, sm: 4, md: 6 }
    }}>
      <Box sx={{ 
        maxWidth: 600, 
        mx: 'auto',
        textAlign: 'center'
      }}>
        {/* Success Animation */}
        <Box sx={{ 
          display: 'flex', 
          justifyContent: 'center', 
          mb: 4,
          animation: 'bounceIn 1s ease-out',
          '@keyframes bounceIn': {
            '0%': {
              opacity: 0,
              transform: 'scale(0.3)',
            },
            '50%': {
              opacity: 1,
              transform: 'scale(1.05)',
            },
            '70%': {
              transform: 'scale(0.9)',
            },
            '100%': {
              opacity: 1,
              transform: 'scale(1)',
            },
          },
        }}>
          <Box sx={{
            width: 120,
            height: 120,
            borderRadius: '50%',
            bgcolor: '#4caf50',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 8px 32px rgba(76, 175, 80, 0.3)',
            animation: 'pulse 2s infinite',
            '@keyframes pulse': {
              '0%': {
                boxShadow: '0 8px 32px rgba(76, 175, 80, 0.3)',
              },
              '50%': {
                boxShadow: '0 8px 32px rgba(76, 175, 80, 0.6)',
              },
              '100%': {
                boxShadow: '0 8px 32px rgba(76, 175, 80, 0.3)',
              },
            },
          }}>
            <CheckCircleIcon sx={{ fontSize: 60, color: 'white' }} />
          </Box>
        </Box>

        {/* Success Message */}
        <Typography variant="h4" sx={{ 
          fontWeight: 700, 
          color: '#2e7d32', 
          mb: 2,
          animation: 'fadeInUp 0.8s ease-out 0.2s both',
          '@keyframes fadeInUp': {
            '0%': {
              opacity: 0,
              transform: 'translateY(30px)',
            },
            '100%': {
              opacity: 1,
              transform: 'translateY(0)',
            },
          },
        }}>
          Order Placed Successfully!
        </Typography>

        <Typography variant="body1" sx={{ 
          color: '#666', 
          mb: 4,
          animation: 'fadeInUp 0.8s ease-out 0.4s both',
        }}>
          Thank you for your order. We're preparing your delicious food!
        </Typography>

        {/* Order Details Card */}
        <Card sx={{ 
          mb: 4, 
          borderRadius: 3,
          boxShadow: '0 8px 32px rgba(0,0,0,0.1)',
          animation: 'fadeInUp 0.8s ease-out 0.6s both',
        }}>
          <CardContent sx={{ p: 4 }}>
            <Stack spacing={3}>
              {/* Order Number */}
              <Box sx={{ textAlign: 'center' }}>
                <Typography variant="h6" sx={{ color: '#1976d2', fontWeight: 700, mb: 1 }}>
                  Order Number
                </Typography>
                <Chip 
                  label={orderNumber} 
                  sx={{ 
                    bgcolor: '#e3f7ff', 
                    color: '#1976d2', 
                    fontWeight: 700,
                    fontSize: 16,
                    py: 1
                  }} 
                />
              </Box>

              <Divider />

              {/* Payment Details - Enhanced for Mobile */}
              {orderData?.paymentMethod === 'Razorpay' && orderData?.paymentDetails && (
                <>
                  <Box>
                    <Typography variant="h6" sx={{ fontWeight: 700, color: '#333', mb: 2, textAlign: 'center' }}>
                      Payment Details
                    </Typography>
                    <Paper sx={{ p: 2, bgcolor: '#f8f9fa' }}>
                      <Stack spacing={2}>
                        {/* Payment ID */}
                        <Box>
                          <Typography variant="body2" sx={{ color: '#666', fontWeight: 600, mb: 0.5 }}>
                            Payment ID
                          </Typography>
                          <Typography 
                            variant="body1" 
                            sx={{ 
                              fontWeight: 700, 
                              color: '#1976d2',
                              wordBreak: 'break-all',
                              fontSize: { xs: '0.875rem', sm: '1rem' },
                              fontFamily: 'monospace',
                              bgcolor: '#e3f7ff',
                              p: 1,
                              borderRadius: 1,
                              border: '1px solid #1976d2'
                            }}
                          >
                            {orderData.paymentDetails.paymentId || 'N/A'}
                          </Typography>
                        </Box>

                        {/* Razorpay Order ID */}
                        <Box>
                          <Typography variant="body2" sx={{ color: '#666', fontWeight: 600, mb: 0.5 }}>
                            Razorpay Order ID
                          </Typography>
                          <Typography 
                            variant="body1" 
                            sx={{ 
                              fontWeight: 700, 
                              color: '#1976d2',
                              wordBreak: 'break-all',
                              fontSize: { xs: '0.875rem', sm: '1rem' },
                              fontFamily: 'monospace',
                              bgcolor: '#e3f7ff',
                              p: 1,
                              borderRadius: 1,
                              border: '1px solid #1976d2'
                            }}
                          >
                            {orderData.paymentDetails.orderId || 'N/A'}
                          </Typography>
                        </Box>

                        {/* Database Order ID */}
                        <Box>
                          <Typography variant="body2" sx={{ color: '#666', fontWeight: 600, mb: 0.5 }}>
                            Database Order ID
                          </Typography>
                          <Typography 
                            variant="body1" 
                            sx={{ 
                              fontWeight: 700, 
                              color: '#1976d2',
                              wordBreak: 'break-all',
                              fontSize: { xs: '0.875rem', sm: '1rem' },
                              fontFamily: 'monospace',
                              bgcolor: '#e3f7ff',
                              p: 1,
                              borderRadius: 1,
                              border: '1px solid #1976d2'
                            }}
                          >
                            {orderData._id || 'N/A'}
                          </Typography>
                        </Box>

                        {/* Payment Method */}
                        <Box>
                          <Typography variant="body2" sx={{ color: '#666', fontWeight: 600, mb: 0.5 }}>
                            Payment Method
                          </Typography>
                          <Chip 
                            label={orderData.paymentMethod || 'Cash'} 
                            sx={{ 
                              bgcolor: '#4caf50', 
                              color: 'white', 
                              fontWeight: 700,
                              fontSize: 14
                            }} 
                          />
                        </Box>
                      </Stack>
                    </Paper>
                  </Box>
                  <Divider />
                </>
              )}

            
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 2 }}>
                <AccessTimeIcon sx={{ color: '#ff9800' }} />
                <Box>
                  <Typography variant="body1" sx={{ fontWeight: 600, color: '#333' }}>
                    Order Status
                  </Typography>
                  <Typography variant="body2" sx={{ color: '#666' }}>
                    Preparing your order
                  </Typography>
                </Box>
              </Box>

              {/* Estimated Delivery */}
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 2 }}>
                <LocalShippingIcon sx={{ color: '#2196f3' }} />
                <Box>
                  <Typography variant="body1" sx={{ fontWeight: 600, color: '#333' }}>
                    {orderData?.orderType === 'room' ? 'Estimated Room Service' : 'Estimated Delivery'}
                  </Typography>
                  <Typography variant="body2" sx={{ color: '#666' }}>
                    By {estimatedTime}
                  </Typography>
                </Box>
              </Box>

              <Divider />

              {/* Order Summary */}
              {orderData && (
                <Box>
                  <Typography variant="h6" sx={{ fontWeight: 700, color: '#333', mb: 2 }}>
                    Order Summary
                  </Typography>
                  <Paper sx={{ p: 2, bgcolor: '#f8f9fa' }}>
                    <Typography variant="body2" sx={{ color: '#666', mb: 1 }}>
                      Total Items: {orderData.orderItems?.length || 0}
                    </Typography>
                    <Typography variant="body2" sx={{ color: '#666', mb: 1 }}>
                      Payment Method: {orderData.paymentMethod || 'Cash'}
                    </Typography>
                    {/* Bill breakdown */}
                    <Box sx={{ mb: 1 }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                        <Typography variant="body2" sx={{ color: '#888' }}>Subtotal:</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 700 }}>₹{Number(orderData.subtotal || orderData.charges?.subtotal || 0).toFixed(2)}</Typography>
                      </Box>
                      {orderData?.orderType !== 'room' && (
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                          <Typography variant="body2" sx={{ color: '#888' }}>Packaging Charges:</Typography>
                          <Typography variant="body2" sx={{ fontWeight: 700 }}>₹{Number(orderData.packagingCharges ?? orderData.charges?.packagingCharge ?? 0).toFixed(2)}</Typography>
                        </Box>
                      )}
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                        <Typography variant="body2" sx={{ color: '#888' }}>{orderData?.orderType === 'room' ? 'Room Service (10%):' : 'Delivery Charges:'}</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 700 }}>₹{Number(orderData.deliveryCharges ?? orderData.charges?.deliveryCharge ?? 0).toFixed(2)}</Typography>
                      </Box>
                      {orderData.charges?.gstAmount > 0 && (
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                          <Typography variant="body2" sx={{ color: '#888' }}>GST:</Typography>
                          <Typography variant="body2" sx={{ fontWeight: 700 }}>₹{Number(orderData.gstAmount ?? orderData.charges?.gstAmount ?? 0).toFixed(2)}</Typography>
                        </Box>
                      )}
                      {orderData.appliedCoupon && (
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                          <Typography variant="body2" sx={{ color: '#43a047' }}>Discount ({orderData.appliedCoupon.code}):</Typography>
                          <Typography variant="body2" sx={{ fontWeight: 700, color: '#43a047' }}>-₹{Number(orderData.appliedCoupon.discount || 0).toFixed(2)}</Typography>
                        </Box>
                      )}
                      <Divider sx={{ my: 1 }} />
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Typography variant="h6" sx={{ fontWeight: 900, color: '#222' }}>Total</Typography>
                        <Typography variant="h6" sx={{ fontWeight: 900, color: '#222' }}>
                          ₹{Number(orderData.totalAmount || 0).toFixed(2)}
                        </Typography>
                      </Box>
                    </Box>
                  </Paper>
                </Box>
              )}
            </Stack>
          </CardContent>
        </Card>

        {/* Real-time Order Tracking
        {orderData && (
          <Box sx={{ 
            mb: 4,
            animation: 'fadeInUp 0.8s ease-out 0.7s both',
          }}>
            <OrderTracking 
              order={orderData} 
              onStatusUpdate={handleOrderStatusUpdate}
            />
          </Box>
        )} */}

        {/* Action Buttons */}
        <Stack 
          direction={{ xs: 'column', sm: 'row' }} 
          spacing={2} 
          sx={{ 
            justifyContent: 'center',
            animation: 'fadeInUp 0.8s ease-out 0.8s both',
          }}
        >
          <Button
            variant="contained"
            size="large"
            startIcon={<LocalShippingIcon />}
            onClick={handleTrackOrder}
            sx={{
              bgcolor: '#1976d2',
              color: 'white',
              fontWeight: 700,
              borderRadius: 2,
              px: 4,
              py: 1.5,
              '&:hover': {
                bgcolor: '#1565c0',
                transform: 'translateY(-2px)',
                boxShadow: 4,
              },
              transition: 'all 0.2s ease-in-out'
            }}
          >
            Track Order
          </Button>

          {/* <Button
            variant="outlined"
            size="large"
            startIcon={<ReceiptIcon />}
            onClick={handleViewReceipt}
            sx={{
              borderColor: '#1976d2',
              color: '#1976d2',
              fontWeight: 700,
              borderRadius: 2,
              px: 4,
              py: 1.5,
              '&:hover': {
                borderColor: '#1565c0',
                color: '#1565c0',
                bgcolor: 'rgba(25, 118, 210, 0.04)',
                transform: 'translateY(-2px)',
                boxShadow: 2,
              },
              transition: 'all 0.2s ease-in-out'
            }}
          >
            View Receipt
          </Button> */}

          <Button
            variant="outlined"
            size="large"
            startIcon={<HomeIcon />}
            onClick={handleBackToHome}
            sx={{
              borderColor: '#666',
              color: '#666',
              fontWeight: 700,
              borderRadius: 2,
              px: 4,
              py: 1.5,
              '&:hover': {
                borderColor: '#333',
                color: '#333',
                bgcolor: 'rgba(0, 0, 0, 0.04)',
                transform: 'translateY(-2px)',
                boxShadow: 2,
              },
              transition: 'all 0.2s ease-in-out'
            }}
          >
            Back to Home
          </Button>
        </Stack>

        {/* Additional Info */}
        <Box sx={{ mt: 4, p: 3, bgcolor: '#e8f5e8', borderRadius: 2, mb: 6 }}>
          <Typography variant="body2" sx={{ color: '#2e7d32', textAlign: 'center' }}>
            💡 <strong>Tip:</strong> You can track your order status in real-time from the Orders section. 
            We'll also send you updates via SMS/Email.
          </Typography>
        </Box>
      </Box>
    </Box>
  );
};

export default OrderSuccess; 