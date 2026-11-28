import api from '../utils/axiosConfig';
import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
  Card,
  CardContent,
  Chip,
  Divider,
  Grid,
  CircularProgress,
  Alert,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  IconButton,
  Tooltip
} from '@mui/material';
import {
  Refresh as RefreshIcon,
  CheckCircle as CheckCircleIcon,
  Pending as PendingIcon,
  Error as ErrorIcon,
  Schedule as ScheduleIcon,
  Receipt as ReceiptIcon,
  Close as CloseIcon
} from '@mui/icons-material';
import axios from '../utils/axiosConfig';
import { API_BASE_URL } from '../config';

const RefundStatus = ({ open, onClose, order }) => {
  const [refunds, setRefunds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open && order) {
      fetchRefunds();
    }
  }, [open, order]);

  const fetchRefunds = async () => {
    try {
      setLoading(true);
      setError('');
      
      const response = await api.get(`${API_BASE_URL}/payments/refund/order/${order._id}`);
      setRefunds(response.data.refunds);
    } catch (error) {
      console.error('Error fetching refunds:', error);
      setError('Failed to load refund history');
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'completed':
        return <CheckCircleIcon color="success" />;
      case 'processed':
        return <ScheduleIcon color="info" />;
      case 'pending':
        return <PendingIcon color="warning" />;
      case 'failed':
        return <ErrorIcon color="error" />;
      default:
        return <PendingIcon color="warning" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed':
        return 'success';
      case 'processed':
        return 'info';
      case 'pending':
        return 'warning';
      case 'failed':
        return 'error';
      default:
        return 'warning';
    }
  };

  const getStatusLabel = (status) => {
    switch (status) {
      case 'completed':
        return 'Completed';
      case 'processed':
        return 'Processed';
      case 'pending':
        return 'Pending';
      case 'failed':
        return 'Failed';
      default:
        return 'Unknown';
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleString();
  };

  const formatAmount = (amount) => {
    return `₹${(amount / 100).toFixed(2)}`; // Convert from paise to rupees
  };

  const getReasonLabel = (reason) => {
    const reasonMap = {
      'customer_request': 'Customer Request',
      'order_cancelled': 'Order Cancelled',
      'payment_failure': 'Payment Failure',
      'duplicate_payment': 'Duplicate Payment',
      'service_not_provided': 'Service Not Provided',
      'quality_issue': 'Quality Issue',
      'delivery_issue': 'Delivery Issue',
      'other': 'Other'
    };
    return reasonMap[reason] || reason;
  };

  if (!order) return null;

  return (
    <Dialog 
      open={open} 
      onClose={onClose}
      maxWidth="md"
      fullWidth
    >
      <DialogTitle>
        <Box display="flex" alignItems="center" justifyContent="space-between">
          <Box display="flex" alignItems="center" gap={1}>
            <ReceiptIcon color="primary" />
            Refund History
          </Box>
          <Box display="flex" alignItems="center" gap={1}>
            <Tooltip title="Refresh">
              <IconButton onClick={fetchRefunds} disabled={loading}>
                <RefreshIcon />
              </IconButton>
            </Tooltip>
            <IconButton onClick={onClose}>
              <CloseIcon />
            </IconButton>
          </Box>
        </Box>
      </DialogTitle>

      <DialogContent>
        {/* Order Summary */}
        <Card variant="outlined" sx={{ mb: 2 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Order Summary
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={6}>
                <Typography variant="body2" color="textSecondary">
                  Order ID: {order._id}
                </Typography>
                <Typography variant="body2" color="textSecondary">
                  Amount: ₹{order.totalAmount}
                </Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="body2" color="textSecondary">
                  Status: {order.OrderStatus}
                </Typography>
                <Typography variant="body2" color="textSecondary">
                  Payment: {order.paymentStatus}
                </Typography>
              </Grid>
            </Grid>
          </CardContent>
        </Card>

        {/* Loading State */}
        {loading && (
          <Box display="flex" justifyContent="center" p={3}>
            <CircularProgress />
          </Box>
        )}

        {/* Error State */}
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {/* Refund History */}
        {!loading && !error && (
          <>
            {refunds.length === 0 ? (
              <Alert severity="info">
                No refund history found for this order.
              </Alert>
            ) : (
              <List>
                {refunds.map((refund, index) => (
                  <React.Fragment key={refund._id}>
                    <ListItem alignItems="flex-start">
                      <ListItemIcon>
                        {getStatusIcon(refund.status)}
                      </ListItemIcon>
                      <ListItemText
                        primary={
                          <Box display="flex" alignItems="center" gap={1}>
                            <Typography variant="subtitle1" fontWeight="bold">
                              Refund #{refund.razorpayRefundId}
                            </Typography>
                            <Chip 
                              label={getStatusLabel(refund.status)}
                              color={getStatusColor(refund.status)}
                              size="small"
                            />
                          </Box>
                        }
                        secondary={
                          <Box mt={1}>
                            <Grid container spacing={2}>
                              <Grid item xs={12} sm={6}>
                                <Typography variant="body2" color="textSecondary">
                                  Amount: {formatAmount(refund.amount)}
                                </Typography>
                                <Typography variant="body2" color="textSecondary">
                                  Reason: {getReasonLabel(refund.reason)}
                                </Typography>
                                <Typography variant="body2" color="textSecondary">
                                  Description: {refund.description}
                                </Typography>
                              </Grid>
                              <Grid item xs={12} sm={6}>
                                <Typography variant="body2" color="textSecondary">
                                  Created: {formatDate(refund.createdAt)}
                                </Typography>
                                <Typography variant="body2" color="textSecondary">
                                  Processed: {formatDate(refund.processedAt)}
                                </Typography>
                                <Typography variant="body2" color="textSecondary">
                                  Completed: {formatDate(refund.completedAt)}
                                </Typography>
                              </Grid>
                            </Grid>
                            {refund.notes && (
                              <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
                                Notes: {refund.notes}
                              </Typography>
                            )}
                          </Box>
                        }
                      />
                    </ListItem>
                    {index < refunds.length - 1 && <Divider />}
                  </React.Fragment>
                ))}
              </List>
            )}
          </>
        )}
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose}>
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default RefundStatus; 