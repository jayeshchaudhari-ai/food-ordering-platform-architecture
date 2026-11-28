import {
  Box,
  Card,
  CardContent,
  Typography,
  Rating,
  Chip,
  Grid,
  Paper,
  Divider,
  CircularProgress,
  Alert,
  Avatar,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Snackbar
} from '@mui/material';
import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import StarIcon from '@mui/icons-material/Star';
import PersonIcon from '@mui/icons-material/Person';
import RestaurantIcon from '@mui/icons-material/Restaurant';
import DateRangeIcon from '@mui/icons-material/DateRange';
import DeleteIcon from '@mui/icons-material/Delete';
import api from '../utils/axiosConfig';
import { API_BASE_URL } from "../config";

const MyReviews = () => {
  const { userData, isLogin } = useSelector((state) => state.user);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success'
  });

  const fetchMyReviews = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/reviews/displayreviews?customerId=${userData._id}`);
      setReviews(response.data);
    } catch (error) {
      console.error('Error fetching reviews:', error);
      setSnackbar({
        open: true,
        message: 'Error fetching reviews',
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getRatingColor = (rating) => {
    if (rating >= 4) return 'success';
    if (rating >= 3) return 'warning';
    return 'error';
  };

  const getRatingText = (rating) => {
    if (rating === 5) return 'Excellent';
    if (rating === 4) return 'Very Good';
    if (rating === 3) return 'Good';
    if (rating === 2) return 'Fair';
    return 'Poor';
  };

  useEffect(() => {
    if (isLogin && userData?._id) {
      fetchMyReviews();
    } else {
      setLoading(false);
    }
  }, [isLogin, userData?._id]);

  if (!isLogin) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="warning">
          Please login to view your reviews
        </Alert>
      </Box>
    );
  }

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom>
        My Reviews
      </Typography>

      {reviews.length === 0 ? (
        <Paper elevation={2} sx={{ p: 4, textAlign: 'center' }}>
          <StarIcon sx={{ fontSize: 60, color: 'text.secondary', mb: 2 }} />
          <Typography variant="h6" color="textSecondary">
            No reviews yet
          </Typography>
          <Typography variant="body2" color="textSecondary">
            Your reviews will appear here once you rate your orders.
          </Typography>
        </Paper>
      ) : (
        <Grid container spacing={3}>
          {reviews.map((review) => (
            <Grid item xs={12} md={6} key={review._id}>
              <Card elevation={2} sx={{ height: '100%' }}>
                <CardContent>
                  <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={2}>
                    <Box display="flex" alignItems="center" gap={1}>
                      <Avatar>
                        <PersonIcon />
                      </Avatar>
                      <Box>
                        <Typography variant="subtitle1" fontWeight="bold">
                          {review.CustomerId?.CustomerName || 'You'}
                        </Typography>
                        <Typography variant="body2" color="textSecondary">
                          {review.CustomerId?.CustomerEmail || 'No email'}
                        </Typography>
                      </Box>
                    </Box>
                  </Box>

                  <Box display="flex" alignItems="center" gap={1} mb={2}>
                    <Rating value={review.Rating} readOnly size="small" />
                    <Chip
                      label={getRatingText(review.Rating)}
                      color={getRatingColor(review.Rating)}
                      size="small"
                    />
                  </Box>

                  {review.Comment && (
                    <Typography variant="body2" mb={2} sx={{ fontStyle: 'italic' }}>
                      "{review.Comment}"
                    </Typography>
                  )}

                  {/* Review Images */}
                  {review.Images && review.Images.length > 0 && (
                    <Box sx={{ mb: 2 }}>
                      <Typography variant="body2" color="textSecondary" gutterBottom>
                        Photos:
                      </Typography>
                      <Grid container spacing={1}>
                        {review.Images.map((image, index) => (
                          <Grid item xs={4} key={index}>
                            <img
                              src={`${API_BASE_URL.replace('/api', '')}/uploads/${image}`}
                              alt={`Review ${index + 1}`}
                              style={{
                                width: '100%',
                                height: 80,
                                objectFit: 'cover',
                                borderRadius: 4
                              }}
                            />
                          </Grid>
                        ))}
                      </Grid>
                    </Box>
                  )}

                  {/* After the rating/comment, before the divider, add order details if available */}
                  {review.OrderId && (
                    <Box sx={{ mb: 2 }}>
                      <Typography variant="body2" fontWeight="bold" mb={1} sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        Order Details:
                      </Typography>
                      {/* Order Items */}
                      {review.OrderId.orderItems && review.OrderId.orderItems.length > 0 && (
                        <Box mb={1}>
                          <Typography variant="body2" fontWeight="bold" mb={0.5}>
                            Items:
                          </Typography>
                          <ul style={{ margin: 0, paddingLeft: 18 }}>
                            {review.OrderId.orderItems.map((item, idx) => (
                              <li key={idx}>
                                <Typography variant="body2">
                                  {item.dishId?.DishName || 'Unknown Dish'} x{item.quantity} (₹{item.price})
                                </Typography>
                              </li>
                            ))}
                          </ul>
                        </Box>
                      )}
                      {/* Total Amount */}
                      <Typography variant="body2" fontWeight="bold">
                        Total Amount: ₹{review.OrderId.totalAmount || 'N/A'}
                      </Typography>
                      {/* Order Date */}
                      <Typography variant="body2" color="textSecondary">
                        Order Date: {formatDate(review.OrderId.OrderDate)}
                      </Typography>
                    </Box>
                  )}

                  <Divider sx={{ my: 1 }} />

                  <Box display="flex" justifyContent="space-between" alignItems="center">
                    <Box display="flex" alignItems="center" gap={1}>
                      <DateRangeIcon fontSize="small" color="action" />
                      <Typography variant="caption" color="textSecondary">
                        {formatDate(review.ReviewDate)}
                      </Typography>
                    </Box>
                    {/* Update the Chip for order amount to use review.OrderId.totalAmount */}
                    <Chip
                      icon={<RestaurantIcon />}
                      label={`Order: ₹${review.OrderId?.totalAmount || 'N/A'}`}
                      size="small"
                      variant="outlined"
                    />
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {/* Snackbar for notifications */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
      >
        <Alert
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          severity={snackbar.severity}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default MyReviews; 