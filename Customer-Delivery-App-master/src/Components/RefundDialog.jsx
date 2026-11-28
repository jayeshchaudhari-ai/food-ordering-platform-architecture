import api from '../utils/axiosConfig';
import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  CircularProgress,
  Box,
  Chip,
  Divider,
  Grid,
  Card,
  CardContent
} from '@mui/material';
import {
  Warning as WarningIcon,
  CheckCircle as CheckCircleIcon,
  Error as ErrorIcon,
  Info as InfoIcon
} from '@mui/icons-material';
import axios from '../utils/axiosConfig';
import { API_BASE_URL } from '../config';

const RefundDialog = ({ open, onClose, order, onRefundSuccess }) => {
  const [loading, setLoading] = useState(false);
  const [eligibilityLoading, setEligibilityLoading] = useState(true);
  const [eligibility, setEligibility] = useState(null);
  const [reason, setReason] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const refundReasons = [
    { value: 'customer_request', label: 'Customer Request' },
    { value: 'order_cancelled', label: 'Order Cancelled' },
    { value: 'payment_failure', label: 'Payment Failure' },
    { value: 'duplicate_payment', label: 'Duplicate Payment' },
    { value: 'service_not_provided', label: 'Service Not Provided' },
    { value: 'quality_issue', label: 'Quality Issue' },
    { value: 'delivery_issue', label: 'Delivery Issue' },
    { value: 'other', label: 'Other' }
  ];

  useEffect(() => {
    if (open && order) {
      checkEligibility();
    }
  }, [open, order]);

  const checkEligibility = async () => {
    try {
      setEligibilityLoading(true);
      const response = await api.get(`${API_BASE_URL}/payments/refund/eligibility/${order._id}`);
      setEligibility(response.data);
    } catch (error) {
      console.error('Error checking eligibility:', error);
      setError('Failed to check refund eligibility');
    } finally {
      setEligibilityLoading(false);
    }
  };

  const handleRefund = async () => {
    if (!reason || !description) {
      setError('Please provide both reason and description');
      return;
    }

    try {
      setLoading(true);
      setError('');
      setSuccess('');

      const refundData = {
        paymentId: order.paymentDetails?.paymentId,
        orderId: order._id,
        customerId: order.customerId,
        reason: reason,
        description: description
      };

      const response = await api.post(`${API_BASE_URL}/payments/refund`, refundData);

      setSuccess('Refund request submitted successfully! You will receive the refund within 5-7 business days.');
      
      // Call success callback
      if (onRefundSuccess) {
        onRefundSuccess(response.data.refund);
      }

      // Close dialog after 3 seconds
      setTimeout(() => {
        onClose();
      }, 3000);

    } catch (error) {
      console.error('Error processing refund:', error);
      setError(error.response?.data?.message || 'Failed to process refund request');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setReason('');
    setDescription('');
    setError('');
    setSuccess('');
    setEligibility(null);
    onClose();
  };

  const getEligibilityIcon = () => {
    if (!eligibility) return <InfoIcon />;
    return eligibility.isEligible ? <CheckCircleIcon color="success" /> : <ErrorIcon color="error" />;
  };

  const getEligibilityColor = () => {
    if (!eligibility) return 'info';
    return eligibility.isEligible ? 'success' : 'error';
  };

  if (!order) return null;

  return (
    <Dialog 
      open={open} 
      onClose={handleClose}
      maxWidth="md"
      fullWidth
    >
      <DialogTitle>
        <Box display="flex" alignItems="center" gap={1}>
          <WarningIcon color="warning" />
          Request Refund
        </Box>
      </DialogTitle>

      <DialogContent>
        {eligibilityLoading ? (
          <Box display="flex" justifyContent="center" p={3}>
            <CircularProgress />
          </Box>
        ) : (
          <>
            {/* Order Details */}
            <Card variant="outlined" sx={{ mb: 2 }}>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Order Details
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
                      Date: {new Date(order.OrderDate).toLocaleDateString()}
                    </Typography>
                  </Grid>
                </Grid>
              </CardContent>
            </Card>

            {/* Eligibility Check */}
            {eligibility && (
              <Alert 
                severity={getEligibilityColor()} 
                icon={getEligibilityIcon()}
                sx={{ mb: 2 }}
              >
                <Typography variant="body1" fontWeight="bold">
                  {eligibility.isEligible ? 'Eligible for Refund' : 'Not Eligible for Refund'}
                </Typography>
                <Typography variant="body2">
                  {eligibility.reason}
                </Typography>
                {eligibility.refundWindow && (
                  <Typography variant="body2" color="textSecondary">
                    Refund Window: {eligibility.refundWindow}
                  </Typography>
                )}
                {eligibility.hoursSinceOrder && (
                  <Typography variant="body2" color="textSecondary">
                    Time since order: {eligibility.hoursSinceOrder} hours
                  </Typography>
                )}
              </Alert>
            )}

            {/* Error Message */}
            {error && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {error}
              </Alert>
            )}

            {/* Success Message */}
            {success && (
              <Alert severity="success" sx={{ mb: 2 }}>
                {success}
              </Alert>
            )}

            {/* Refund Form */}
            {eligibility?.isEligible && !success && (
              <>
                <Divider sx={{ my: 2 }} />
                
                <Typography variant="h6" gutterBottom>
                  Refund Request Details
                </Typography>

                <FormControl fullWidth sx={{ mb: 2 }}>
                  <InputLabel>Refund Reason</InputLabel>
                  <Select
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    label="Refund Reason"
                    required
                  >
                    {refundReasons.map((refundReason) => (
                      <MenuItem key={refundReason.value} value={refundReason.value}>
                        {refundReason.label}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <TextField
                  fullWidth
                  multiline
                  rows={4}
                  label="Description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Please provide detailed description of why you need a refund..."
                  required
                  sx={{ mb: 2 }}
                />

                <Alert severity="info" sx={{ mb: 2 }}>
                  <Typography variant="body2">
                    <strong>Refund Policy:</strong>
                  </Typography>
                  <Typography variant="body2">
                    • Refunds will be processed within 5-7 business days
                  </Typography>
                  <Typography variant="body2">
                    • Full amount will be refunded to your original payment method
                  </Typography>
                  <Typography variant="body2">
                    • You will receive an email confirmation once the refund is processed
                  </Typography>
                </Alert>
              </>
            )}
          </>
        )}
      </DialogContent>

      <DialogActions>
        <Button onClick={handleClose} disabled={loading}>
          {success ? 'Close' : 'Cancel'}
        </Button>
        {eligibility?.isEligible && !success && (
          <Button 
            onClick={handleRefund} 
            variant="contained" 
            color="primary"
            disabled={loading || !reason || !description}
            startIcon={loading ? <CircularProgress size={20} /> : null}
          >
            {loading ? 'Processing...' : 'Submit Refund Request'}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
};

export default RefundDialog; 