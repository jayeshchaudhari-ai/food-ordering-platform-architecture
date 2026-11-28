import React, { useEffect, useState } from 'react';
import {
  Box, Typography, Paper, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Chip, IconButton, Tooltip, Alert, CircularProgress,
  Stack, Button
} from '@mui/material';
import PrintIcon from '@mui/icons-material/Print';
import RefreshIcon from '@mui/icons-material/Refresh';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import api from '../../utils/axiosConfig';
import { API_BASE_URL } from '../../config';

const RoomServiceHistory = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchOrders = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get(`${API_BASE_URL}/orders`);
      const allOrders = Array.isArray(response.data) ? response.data : [];
      // Filter for room orders
      const roomOrders = allOrders.filter(order => order.orderType === 'room');
      // Sort by latest first
      roomOrders.sort((a, b) => new Date(b.createdAt || b.orderDate) - new Date(a.createdAt || a.orderDate));
      setOrders(roomOrders);
    } catch (err) {
      console.error('Error fetching room orders:', err);
      setError(err.message || 'Failed to load room service history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const handleMarkAsPaid = async (orderId) => {
    if (!window.confirm("Are you sure you want to mark this bill as paid?")) return;
    try {
      await api.put(`${API_BASE_URL}/updatepayment/${orderId}`, {
        paymentStatus: 'paid'
      });
      fetchOrders();
    } catch (err) {
      console.error('Error updating payment status:', err);
      alert('Failed to update payment status');
    }
  };

  const handlePrint = (order) => {
    const printWindow = window.open('', '_blank');
    
    let itemsHtml = '';
    if (order.orderItems && order.orderItems.length > 0) {
      itemsHtml = order.orderItems.map(item => `
        <tr>
          <td style="padding: 8px; border-bottom: 1px solid #ddd;">${item.dishId?.DishName || item.dishId?.name || item.dishName || 'Item'}</td>
          <td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: center;">${item.quantity || 1}</td>
          <td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: right;">₹${item.price}</td>
        </tr>
      `).join('');
    } else {
      itemsHtml = '<tr><td colspan="3" style="padding: 8px; text-align: center;">No items found</td></tr>';
    }

    const html = `
      <html>
        <head>
          <title>Print Bill - Room ${order.roomNumber}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; color: #333; }
            .header { text-align: center; margin-bottom: 20px; }
            .header h2 { margin: 0; color: #1976d2; }
            .header p { margin: 5px 0; }
            .info { margin-bottom: 20px; padding-bottom: 10px; border-bottom: 2px dashed #ccc; }
            .info p { margin: 5px 0; font-size: 14px; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
            th { text-align: left; padding: 8px; border-bottom: 2px solid #ccc; background: #f9f9f9; }
            .total { font-weight: bold; font-size: 18px; text-align: right; margin-top: 10px; border-top: 2px solid #333; padding-top: 10px; }
            .footer { text-align: center; margin-top: 30px; font-size: 12px; color: #777; }
          </style>
        </head>
        <body>
          <div class="header">
            <h2>New Regal Palace</h2>
            <p>Room Service Bill</p>
          </div>
          <div class="info">
            <p><strong>Room Number:</strong> ${order.roomNumber || 'N/A'}</p>
            <p><strong>Guest Name:</strong> ${order.guestName || order.customerId?.CustomerName || 'Room Guest'}</p>
            <p><strong>Mobile Number:</strong> ${order.guestMobile || order.customerId?.CustomerPhone || 'N/A'}</p>
            <p><strong>Date:</strong> ${new Date(order.OrderDate || order.createdAt || order.orderDate || new Date()).toLocaleString()}</p>
            <p><strong>Order ID:</strong> ${order._id}</p>
          </div>
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th style="text-align: center;">Qty</th>
                <th style="text-align: right;">Price</th>
              </tr>
            </thead>
            <tbody>
              ${itemsHtml}
            </tbody>
          </table>
          <div style="text-align: right; margin-bottom: 5px; font-size: 14px;">
            Subtotal: ₹${Number(order.charges?.subtotal || order.totalAmount).toFixed(2)}
          </div>
          ${order.charges?.gstAmount ? `<div style="text-align: right; margin-bottom: 5px; font-size: 14px;">GST: ₹${Number(order.charges.gstAmount).toFixed(2)}</div>` : ''}
          ${order.charges?.deliveryCharge ? `<div style="text-align: right; margin-bottom: 5px; font-size: 14px;">Room Service (10%): ₹${Number(order.charges.deliveryCharge).toFixed(2)}</div>` : ''}
          <div class="total">
            Total Amount: ₹${Number(order.totalAmount || order.orderAmount || order.OrderAmount || 0).toFixed(2)}
          </div>
          <div class="footer">
            <p>Thank you for choosing New Regal Palace!</p>
            <p>Status: ${(order.paymentStatus === 'paid' || order.paymentStatus === 'completed') ? 'PAID' : 'UNPAID'}</p>
          </div>
          <script>
            window.onload = function() { window.print(); }
          </script>
        </body>
      </html>
    `;

    printWindow.document.write(html);
    printWindow.document.close();
  };

  return (
    <Box sx={{ p: 3, bgcolor: '#f5f7fa', minHeight: '100vh' }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3 }}>
        <Typography variant="h4" sx={{ fontWeight: 800, color: '#1a1a1a' }}>
          Room Service History
        </Typography>
        <Button 
          variant="outlined" 
          startIcon={<RefreshIcon />} 
          onClick={fetchOrders}
        >
          Refresh
        </Button>
      </Stack>

      {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 5 }}>
          <CircularProgress />
        </Box>
      ) : (
        <TableContainer component={Paper} elevation={0} sx={{ borderRadius: 3, border: '1px solid #e0e0e0' }}>
          <Table>
            <TableHead>
              <TableRow sx={{ bgcolor: '#f8f9fa' }}>
                <TableCell sx={{ fontWeight: 700 }}>Room No.</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Guest Name</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Mobile Number</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Order Date</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Bill Amount</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Payment Status</TableCell>
                <TableCell align="center" sx={{ fontWeight: 700 }}>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {orders.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 5 }}>
                    <Typography color="text.secondary">No room orders found.</Typography>
                  </TableCell>
                </TableRow>
              ) : (
                orders.map((order) => (
                  <TableRow key={order._id} hover>
                    <TableCell sx={{ fontWeight: 600, color: '#1976d2' }}>
                      {order.roomNumber || 'N/A'}
                    </TableCell>
                    <TableCell>{order.guestName || order.customerId?.CustomerName || 'Room Guest'}</TableCell>
                    <TableCell>{order.guestMobile || order.customerId?.CustomerPhone || 'N/A'}</TableCell>
                    <TableCell>
                      {new Date(order.OrderDate || order.createdAt || order.orderDate || new Date()).toLocaleString('en-IN', {
                        dateStyle: 'medium', timeStyle: 'short'
                      })}
                    </TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>
                      ₹{Number(order.totalAmount || order.orderAmount || order.OrderAmount || 0).toFixed(2)}
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={(order.paymentStatus === 'paid' || order.paymentStatus === 'completed') ? 'PAID' : 'UNPAID'}
                        color={(order.paymentStatus === 'paid' || order.paymentStatus === 'completed') ? 'success' : 'error'}
                        size="small"
                        sx={{ fontWeight: 600 }}
                      />
                    </TableCell>
                    <TableCell align="center">
                      <Tooltip title="Print Bill">
                        <IconButton onClick={() => handlePrint(order)} color="primary">
                          <PrintIcon />
                        </IconButton>
                      </Tooltip>
                      {(order.paymentStatus !== 'paid' && order.paymentStatus !== 'completed') && (
                        <Tooltip title="Mark as Paid">
                          <IconButton onClick={() => handleMarkAsPaid(order._id)} color="success">
                            <CheckCircleIcon />
                          </IconButton>
                        </Tooltip>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Box>
  );
};

export default RoomServiceHistory;
