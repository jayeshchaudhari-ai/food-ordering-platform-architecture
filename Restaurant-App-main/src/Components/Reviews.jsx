import { 
  Typography, Box, Card, CardContent, Grid, Rating, Chip, Avatar, 
  IconButton, Dialog, DialogTitle, DialogContent, DialogActions, 
  Button, Snackbar, Alert, CircularProgress, Paper, Divider,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  useTheme, useMediaQuery, Tabs, Tab, Badge, Tooltip, Accordion,
  AccordionSummary, AccordionDetails, List, ListItem, ListItemText,
  ImageList, ImageListItem, ImageListItemBar
} from '@mui/material';
import React, { useEffect, useState } from 'react';
import DeleteIcon from '@mui/icons-material/Delete';
import StarIcon from '@mui/icons-material/Star';
import PersonIcon from '@mui/icons-material/Person';
import RestaurantIcon from '@mui/icons-material/Restaurant';
import DateRangeIcon from '@mui/icons-material/DateRange';
import PhoneIcon from '@mui/icons-material/Phone';
import EmailIcon from '@mui/icons-material/Email';
import ReceiptIcon from '@mui/icons-material/Receipt';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import PaymentIcon from '@mui/icons-material/Payment';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import api from '../utils/axiosConfig';
import { API_BASE_URL } from '../config';

const Reviews = () => {
  const [reviews, setReviews] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedReview, setSelectedReview] = useState(null);
  const [viewMode, setViewMode] = useState(0); // 0: Cards, 1: Table
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success'
  });
  const [orderCounts, setOrderCounts] = useState({});

  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const fetchOrderCounts = async (reviews) => {
    const uniqueCustomerIds = [
      ...new Set(reviews.map(r => r.CustomerId?._id).filter(Boolean))
    ];
    const counts = {};
    await Promise.all(uniqueCustomerIds.map(async (id) => {
      try {
        const res = await api.get(`/orders/count/${id}`);
        counts[id] = res.data.count || 0;
      } catch {
        counts[id] = 0;
      }
    }));
    setOrderCounts(counts);
  };

  const fetchReviews = async () => {
    try {
      setLoading(true);
      const [reviewsResponse, statsResponse] = await Promise.all([
        api.get('/reviews/displayreviews'),
        api.get('/reviews/stats')
      ]);
      
      setReviews(reviewsResponse.data);
      setStats(statsResponse.data);
      fetchOrderCounts(reviewsResponse.data);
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

  const handleDeleteReview = async () => {
    try {
      await api.delete(`/reviews/deletereview/${selectedReview._id}`);
      setReviews(prev => prev.filter(review => review._id !== selectedReview._id));
      setDeleteDialogOpen(false);
      setSelectedReview(null);
      setSnackbar({
        open: true,
        message: 'Review deleted successfully',
        severity: 'success'
      });
      // Refresh stats
      const statsResponse = await api.get('/reviews/stats');
      setStats(statsResponse.data);
    } catch (error) {
      console.error('Error deleting review:', error);
      setSnackbar({
        open: true,
        message: 'Error deleting review',
        severity: 'error'
      });
    }
  };

  const handleDeleteClick = (review) => {
    setSelectedReview(review);
    setDeleteDialogOpen(true);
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
    fetchReviews();
  }, []);

  const renderStats = () => (
    <Paper elevation={2} sx={{ p: 3, mb: 3 }}>
      <Typography variant="h5" gutterBottom sx={{ fontWeight: 'bold', color: 'primary.main' }}>
        Restaurant Rating Overview
      </Typography>
      
      {/* Overall Rating Display */}
      <Box sx={{ 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center', 
        mb: 3,
        p: 3,
        bgcolor: 'primary.light',
        borderRadius: 2,
        color: 'white'
      }}>
        <Box sx={{ textAlign: 'center', mr: 3 }}>
          <Typography variant="h2" sx={{ fontWeight: 'bold', mb: 1 }}>
            {stats?.averageRating?.toFixed(1) || '0.0'}
          </Typography>
          <Rating 
            value={stats?.averageRating || 0} 
            readOnly 
            precision={0.1}
            size="large"
            sx={{ mb: 1 }}
          />
          <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
            {stats?.averageRating >= 4.5 ? 'Excellent' :
             stats?.averageRating >= 4.0 ? 'Very Good' :
             stats?.averageRating >= 3.5 ? 'Good' :
             stats?.averageRating >= 3.0 ? 'Fair' : 'Poor'}
          </Typography>
        </Box>
        <Box sx={{ borderLeft: '2px solid rgba(255,255,255,0.3)', pl: 3 }}>
          <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 1 }}>
            {stats?.totalReviews || 0}
          </Typography>
          <Typography variant="body1">
            Total Reviews
          </Typography>
        </Box>
      </Box>

      {/* Rating Statistics Grid */}
      <Grid container spacing={3}>
        <Grid item xs={12} sm={4}>
          <Box textAlign="center" sx={{ p: 2, bgcolor: 'grey.50', borderRadius: 2 }}>
            <Typography variant="h4" color="primary" sx={{ fontWeight: 'bold' }}>
              {stats?.totalReviews || 0}
            </Typography>
            <Typography variant="body2" color="textSecondary">
              Total Reviews
            </Typography>
          </Box>
        </Grid>
        <Grid item xs={12} sm={4}>
          <Box textAlign="center" sx={{ p: 2, bgcolor: 'grey.50', borderRadius: 2 }}>
            <Typography variant="h4" color="primary" sx={{ fontWeight: 'bold' }}>
              {stats?.averageRating?.toFixed(1) || '0.0'}
            </Typography>
            <Typography variant="body2" color="textSecondary">
              Average Rating
            </Typography>
          </Box>
        </Grid>
        <Grid item xs={12} sm={4}>
          <Box textAlign="center" sx={{ p: 2, bgcolor: 'grey.50', borderRadius: 2 }}>
            <Typography variant="h4" color="primary" sx={{ fontWeight: 'bold' }}>
              {stats?.ratingDistribution ? 
                Math.max(...stats.ratingDistribution.map(item => item.count)) : 0}
            </Typography>
            <Typography variant="body2" color="textSecondary">
              Most Common Rating
            </Typography>
          </Box>
        </Grid>
      </Grid>
      
      {/* Rating Distribution */}
      {stats?.ratingDistribution && (
        <Box mt={4}>
          <Typography variant="h6" gutterBottom sx={{ fontWeight: 'bold' }}>
            Rating Distribution
          </Typography>
          <Grid container spacing={2}>
            {[5, 4, 3, 2, 1].map((rating) => {
              const ratingData = stats.ratingDistribution.find(item => item._id === rating);
              const count = ratingData?.count || 0;
              const percentage = stats.totalReviews > 0 ? (count / stats.totalReviews * 100).toFixed(1) : 0;
              
              return (
                <Grid item xs={12} sm={6} md={2.4} key={rating}>
                  <Box sx={{ 
                    p: 2, 
                    border: '1px solid #e0e0e0', 
                    borderRadius: 2,
                    textAlign: 'center',
                    bgcolor: 'white'
                  }}>
                    <Box display="flex" alignItems="center" justifyContent="center" mb={1}>
                      <Rating value={rating} readOnly size="small" />
                    </Box>
                    <Typography variant="h6" sx={{ fontWeight: 'bold', color: 'primary.main' }}>
                      {count}
                    </Typography>
                    <Typography variant="body2" color="textSecondary">
                      reviews ({percentage}%)
                    </Typography>
                    {/* Progress bar */}
                    <Box sx={{ 
                      width: '100%', 
                      height: 4, 
                      bgcolor: 'grey.200', 
                      borderRadius: 2, 
                      mt: 1,
                      overflow: 'hidden'
                    }}>
                      <Box sx={{ 
                        width: `${percentage}%`, 
                        height: '100%', 
                        bgcolor: rating >= 4 ? 'success.main' : rating >= 3 ? 'warning.main' : 'error.main',
                        transition: 'width 0.3s ease'
                      }} />
                    </Box>
                  </Box>
                </Grid>
              );
            })}
          </Grid>
        </Box>
      )}

      {/* Rating Summary */}
      <Box mt={3} p={2} bgcolor="success.light" borderRadius={2}>
        <Typography variant="body1" sx={{ fontWeight: 'bold', color: 'success.dark' }}>
          📊 Rating Summary: 
          {stats?.averageRating >= 4.5 ? ' Outstanding performance! Customers love your food.' :
           stats?.averageRating >= 4.0 ? ' Great job! Most customers are satisfied.' :
           stats?.averageRating >= 3.5 ? ' Good performance. Room for improvement.' :
           stats?.averageRating >= 3.0 ? ' Fair performance. Consider addressing customer feedback.' :
           ' Needs improvement. Focus on customer satisfaction.'}
        </Typography>
      </Box>
    </Paper>
  );

  const renderReviewCard = (review) => (
    <Card key={review._id} elevation={2} sx={{ height: '100%' }}>
      <CardContent>
        <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={2}>
          <Box display="flex" alignItems="center" gap={1}>
            <Avatar 
              src={review.CustomerId?.profilePicture ? `${API_BASE_URL.replace('/api', '')}/uploads/${review.CustomerId.profilePicture}` : null}
              sx={{ 
                width: 50, 
                height: 50,
                bgcolor: review.CustomerId?.profilePicture ? 'transparent' : 'primary.main'
              }}
            >
              {!review.CustomerId?.profilePicture && (
                review.CustomerId?.CustomerName ? 
                  review.CustomerId.CustomerName.charAt(0).toUpperCase() : 
                  <PersonIcon />
              )}
            </Avatar>
            <Box>
              <Typography variant="subtitle1" fontWeight="bold">
                {review.CustomerId?.CustomerName || 'Anonymous'}
              </Typography>
              <Typography variant="body2" color="textSecondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <PhoneIcon fontSize="small" />
                {review.CustomerId?.CustomerMob || 'No mobile'}
              </Typography>
              <Typography variant="body2" color="textSecondary">
                Orders placed: {orderCounts[review.CustomerId?._id] ?? <CircularProgress size={12} />}
              </Typography>
            </Box>
          </Box>
          <IconButton 
            color="error" 
            size="small"
            onClick={() => handleDeleteClick(review)}
          >
            <DeleteIcon />
          </IconButton>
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
            <Typography variant="body2" color="textSecondary" gutterBottom sx={{ fontWeight: 'bold' }}>
              📸 Photos shared by customer:
            </Typography>
            <ImageList sx={{ width: '100%', height: 'auto', maxHeight: 200 }} cols={3} rowHeight={100}>
              {review.Images.map((image, index) => (
                <ImageListItem key={index} sx={{ cursor: 'pointer' }}>
                  <img
                    src={`${API_BASE_URL.replace('/api', '')}/uploads/${image}`}
                    alt={`Review photo ${index + 1}`}
                    loading="lazy"
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      borderRadius: 4
                    }}
                    onClick={() => {
                      // Open image in new tab for full view
                      window.open(`${API_BASE_URL.replace('/api', '')}/uploads/${image}`, '_blank');
                    }}
                  />
                  <ImageListItemBar
                    title={`Photo ${index + 1}`}
                    sx={{
                      background: 'rgba(0,0,0,0.5)',
                      '& .MuiImageListItemBar-title': {
                        fontSize: '0.75rem',
                        color: 'white'
                      }
                    }}
                  />
                </ImageListItem>
              ))}
            </ImageList>
          </Box>
        )}

        <Divider sx={{ my: 1 }} />

        {/* Order Information */}
        {review.OrderId && (
          <Accordion sx={{ mt: 2, boxShadow: 'none', border: '1px solid #e0e0e0' }}>
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <Box display="flex" alignItems="center" gap={1}>
                <ReceiptIcon fontSize="small" color="primary" />
                <Typography variant="subtitle2" fontWeight="bold">
                  Order Details
                </Typography>
                <Chip 
                  label={`Order #${review.OrderId._id?.slice(-8) || 'N/A'}`}
                  size="small"
                  variant="outlined"
                  color="primary"
                />
              </Box>
            </AccordionSummary>
            <AccordionDetails>
              <Box>
                {/* Order ID and Amount */}
                <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                  <Typography variant="body2" fontWeight="bold">
                    Order ID: {review.OrderId._id?.slice(-8) || 'N/A'}
                  </Typography>
                  <Chip 
                    icon={<PaymentIcon />}
                    label={`₹${Number(review.OrderId.totalAmount || 0).toFixed(2)}`}
                    size="small"
                    color="success"
                  />
                </Box>
                {/* Order Items */}
                {review.OrderId.orderItems && review.OrderId.orderItems.length > 0 && (
                  <Box mb={2}>
                    <Typography variant="body2" fontWeight="bold" mb={1} sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <ShoppingCartIcon fontSize="small" />
                      Order Items:
                    </Typography>
                    <List dense sx={{ py: 0 }}>
                      {review.OrderId.orderItems.map((item, index) => (
                        <ListItem key={index} sx={{ py: 0.5, px: 0 }}>
                          <ListItemText
                            primary={
                              <Typography variant="body2">
                                {item.dishId?.DishName || 'Unknown Dish'} x{item.quantity}
                              </Typography>
                            }
                            secondary={`₹${Number(item.price).toFixed(2)} each`}
                          />
                        </ListItem>
                      ))}
                    </List>
                  </Box>
                )}
                {/* Order Date */}
                <Box display="flex" alignItems="center" gap={1} mb={2}>
                  <DateRangeIcon fontSize="small" color="action" />
                  <Typography variant="caption" color="textSecondary">
                    {formatDate(review.OrderId.OrderDate)}
                  </Typography>
                </Box>
                {/* Payment Method */}
                {review.OrderId.paymentMethod && (
                  <Box mb={2}>
                    <Typography variant="body2" fontWeight="bold" mb={1} sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <PaymentIcon fontSize="small" />
                      Payment Method:
                    </Typography>
                    <Chip 
                      label={review.OrderId.paymentMethod}
                      size="small"
                      variant="outlined"
                    />
                  </Box>
                )}
                {/* Order Status */}
                {review.OrderId.OrderStatus && (
                  <Box>
                    <Typography variant="body2" fontWeight="bold" mb={1}>
                      Order Status:
                    </Typography>
                    <Chip 
                      label={review.OrderId.OrderStatus}
                      size="small"
                      color={
                        review.OrderId.OrderStatus === 'delivered' ? 'success' :
                        review.OrderId.OrderStatus === 'cancelled' ? 'error' :
                        'warning'
                      }
                    />
                  </Box>
                )}
                {/* Delivery Address */}
                {review.OrderId.deliveryAddress && (
                  <Box mb={2}>
                    <Typography variant="body2" fontWeight="bold" mb={1} sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <LocationOnIcon fontSize="small" />
                      Delivery Address:
                    </Typography>
                    <Typography variant="body2" color="textSecondary">
                      {review.OrderId.deliveryAddress.fullAddress || 
                        `${review.OrderId.deliveryAddress.street || ''}, ${review.OrderId.deliveryAddress.city || ''}, ${review.OrderId.deliveryAddress.state || ''} ${review.OrderId.deliveryAddress.zipCode || ''}`}
                    </Typography>
                  </Box>
                )}
              </Box>
            </AccordionDetails>
          </Accordion>
        )}

        <Box display="flex" justifyContent="space-between" alignItems="center" mt={2}>
          <Box display="flex" alignItems="center" gap={1}>
            <DateRangeIcon fontSize="small" color="action" />
            <Typography variant="caption" color="textSecondary">
              {formatDate(review.ReviewDate)}
            </Typography>
          </Box>
          {review.OrderId && (
            <Chip 
              icon={<RestaurantIcon />}
              label={`₹${review.OrderId.TotalAmount || 'N/A'}`}
              size="small"
              variant="outlined"
            />
          )}
        </Box>
      </CardContent>
    </Card>
  );

  const renderReviewTable = () => (
    <TableContainer component={Paper} elevation={2}>
      <Table>
        <TableHead>
          <TableRow>
            <TableCell>Customer</TableCell>
            <TableCell>Contact Info</TableCell>
            <TableCell>Rating</TableCell>
            <TableCell>Comment</TableCell>
            <TableCell>Photos</TableCell>
            <TableCell>Order Details</TableCell>
            <TableCell>Date</TableCell>
            <TableCell>Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {reviews.map((review) => (
            <TableRow key={review._id}>
              <TableCell>
                <Box display="flex" alignItems="center" gap={1}>
                  <Avatar 
                    src={review.CustomerId?.profilePicture ? `${API_BASE_URL.replace('/api', '')}/uploads/${review.CustomerId.profilePicture}` : null}
                    sx={{ 
                      width: 32, 
                      height: 32,
                      bgcolor: review.CustomerId?.profilePicture ? 'transparent' : 'primary.main'
                    }}
                  >
                    {!review.CustomerId?.profilePicture && (
                      review.CustomerId?.CustomerName ? 
                        review.CustomerId.CustomerName.charAt(0).toUpperCase() : 
                        <PersonIcon />
                    )}
                  </Avatar>
                  <Box>
                    <Typography variant="subtitle2" fontWeight="bold">
                      {review.CustomerId?.CustomerName || 'Anonymous'}
                    </Typography>
                    <Typography variant="body2" sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.5 }}>
                      <PhoneIcon fontSize="small" />
                      {review.CustomerId?.CustomerMob || 'No mobile'}
                    </Typography>
                    <Typography variant="body2" color="textSecondary">
                      Orders placed: {orderCounts[review.CustomerId?._id] ?? <CircularProgress size={12} />}
                    </Typography>
                  </Box>
                </Box>
              </TableCell>
              <TableCell>
                <Box>
                  <Typography variant="body2" sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.5 }}>
                    <EmailIcon fontSize="small" />
                    {review.CustomerId?.CustomerEmail || 'No email'}
                  </Typography>
                  {review.CustomerId?.CustomerMob && (
                    <Typography variant="body2" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <PhoneIcon fontSize="small" />
                      {review.CustomerId.CustomerMob}
                    </Typography>
                  )}
                </Box>
              </TableCell>
              <TableCell>
                <Box display="flex" alignItems="center" gap={1}>
                  <Rating value={review.Rating} readOnly size="small" />
                  <Chip 
                    label={getRatingText(review.Rating)}
                    color={getRatingColor(review.Rating)}
                    size="small"
                  />
                </Box>
              </TableCell>
              <TableCell>
                <Typography variant="body2" sx={{ maxWidth: 200 }}>
                  {review.Comment || 'No comment'}
                </Typography>
              </TableCell>
              <TableCell>
                {review.Images && review.Images.length > 0 ? (
                  <Box sx={{ display: 'flex', gap: 0.5 }}>
                    {review.Images.slice(0, 3).map((image, index) => (
                      <Tooltip key={index} title={`Photo ${index + 1}`}>
                        <img
                          src={`${API_BASE_URL.replace('/api', '')}/uploads/${image}`}
                          alt={`Review photo ${index + 1}`}
                          style={{
                            width: 40,
                            height: 40,
                            objectFit: 'cover',
                            borderRadius: 4,
                            cursor: 'pointer'
                          }}
                          onClick={() => {
                            window.open(`${API_BASE_URL.replace('/api', '')}/uploads/${image}`, '_blank');
                          }}
                        />
                      </Tooltip>
                    ))}
                    {review.Images.length > 3 && (
                      <Chip 
                        label={`+${review.Images.length - 3}`}
                        size="small"
                        variant="outlined"
                        sx={{ height: 40, minWidth: 40 }}
                      />
                    )}
                  </Box>
                ) : (
                  <Typography variant="body2" color="textSecondary">
                    No photos
                  </Typography>
                )}
              </TableCell>
              <TableCell>
                {review.OrderId ? (
                  <Box>
                    <Box display="flex" alignItems="center" gap={1} mb={1}>
                      <ReceiptIcon fontSize="small" color="primary" />
                      <Typography variant="body2" fontWeight="bold">
                        Order #{review.OrderId._id?.slice(-8) || 'N/A'}
                      </Typography>
                    </Box>
                    <Chip 
                      icon={<PaymentIcon />}
                      label={`₹${Number(review.OrderId.totalAmount || 0).toFixed(2)}`}
                      size="small"
                      color="success"
                      sx={{ mb: 1 }}
                    />
                    {review.OrderId.orderItems && review.OrderId.orderItems.length > 0 && (
                      <Tooltip title={
                        <Box>
                          <Typography variant="body2" fontWeight="bold">Order Items:</Typography>
                          {review.OrderId.orderItems.map((item, index) => (
                            <Typography key={index} variant="body2">
                              • {item.dishId?.DishName || 'Unknown Dish'} x{item.quantity} (₹{Number(item.price).toFixed(2)})
                            </Typography>
                          ))}
                        </Box>
                      }>
                        <Chip 
                          icon={<ShoppingCartIcon />}
                          label={`${review.OrderId.orderItems.length} items`}
                          size="small"
                          variant="outlined"
                          sx={{ mt: 1 }}
                        />
                      </Tooltip>
                    )}
                    <Box display="flex" alignItems="center" gap={1} mb={1}>
                      <DateRangeIcon fontSize="small" color="action" />
                      <Typography variant="caption" color="textSecondary">
                        {formatDate(review.OrderId.OrderDate)}
                      </Typography>
                    </Box>
                    {review.OrderId.paymentMethod && (
                      <Chip 
                        label={review.OrderId.paymentMethod}
                        size="small"
                        variant="outlined"
                        sx={{ mb: 1 }}
                      />
                    )}
                    {review.OrderId.OrderStatus && (
                      <Chip 
                        label={review.OrderId.OrderStatus}
                        size="small"
                        color={
                          review.OrderId.OrderStatus === 'delivered' ? 'success' :
                          review.OrderId.OrderStatus === 'cancelled' ? 'error' :
                          'warning'
                        }
                      />
                    )}
                    {review.OrderId.deliveryAddress && (
                      <Typography variant="body2" color="textSecondary">
                        {review.OrderId.deliveryAddress.fullAddress || 
                          `${review.OrderId.deliveryAddress.street || ''}, ${review.OrderId.deliveryAddress.city || ''}, ${review.OrderId.deliveryAddress.state || ''} ${review.OrderId.deliveryAddress.zipCode || ''}`}
                      </Typography>
                    )}
                  </Box>
                ) : (
                  <Typography variant="body2" color="textSecondary">
                    No order data
                  </Typography>
                )}
              </TableCell>
              <TableCell>
                <Typography variant="body2">
                  {formatDate(review.ReviewDate)}
                </Typography>
              </TableCell>
              <TableCell>
                <IconButton 
                  color="error" 
                  size="small"
                  onClick={() => handleDeleteClick(review)}
                >
                  <DeleteIcon />
                </IconButton>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      {/* Overall Rating Header */}
      {stats && (
        <Box sx={{ 
          mt: 0,
          mb: 3, 
          p: 3, 
          bgcolor: 'white', 
          color: 'white', 
          borderRadius: 2,
          textAlign: 'center'
        }}>
          {/* <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 1 }}>
            Restaurant Rating
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 2, mb: 2 }}>
            <Typography variant="h1" sx={{ fontWeight: 'bold' }}>
              {stats.averageRating?.toFixed(1) || '0.0'}
            </Typography>
            <Box>
              <Rating 
                value={stats.averageRating || 0} 
                readOnly 
                precision={0.1}
                size="large"
                sx={{ mb: 1 }}
              />
              <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                {stats.averageRating >= 4.5 ? '⭐ Excellent' :
                 stats.averageRating >= 4.0 ? '👍 Very Good' :
                 stats.averageRating >= 3.5 ? '😊 Good' :
                 stats.averageRating >= 3.0 ? '😐 Fair' : '😞 Poor'}
              </Typography>
            </Box>
          </Box>
          <Typography variant="h6">
            Based on {stats.totalReviews} customer reviews
          </Typography> */}
        </Box>
      )}

      {/* <Typography variant="h4" gutterBottom>
        Customer Reviews
      </Typography> */}

      {stats && renderStats()}

      <Box mb={3}>
        <Tabs value={viewMode} onChange={(e, newValue) => setViewMode(newValue)}>
          <Tab 
            label={
              <Badge badgeContent={reviews.length} color="primary">
                Cards View
              </Badge>
            } 
          />
          <Tab 
            label={
              <Badge badgeContent={reviews.length} color="primary">
                Table View
              </Badge>
            } 
          />
        </Tabs>
      </Box>

      {reviews.length === 0 ? (
        <Paper elevation={2} sx={{ p: 4, textAlign: 'center' }}>
          <StarIcon sx={{ fontSize: 60, color: 'text.secondary', mb: 2 }} />
          <Typography variant="h6" color="textSecondary">
            No reviews yet
          </Typography>
          <Typography variant="body2" color="textSecondary">
            Customer reviews will appear here once they start rating your food.
          </Typography>
        </Paper>
      ) : (
        <>
          {viewMode === 0 ? (
            <Grid container spacing={3}>
              {reviews.map((review) => (
                <Grid item xs={12} sm={6} md={4} key={review._id}>
                  {renderReviewCard(review)}
                </Grid>
              ))}
            </Grid>
          ) : (
            renderReviewTable()
          )}
        </>
      )}

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Delete Review</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete this review? This action cannot be undone.
          </Typography>
          {selectedReview && (
            <Box mt={2} p={2} bgcolor="grey.100" borderRadius={1}>
              {/* Customer Information */}
              <Box display="flex" alignItems="center" gap={2} mb={2}>
                <Avatar 
                  src={selectedReview.CustomerId?.profilePicture ? `${API_BASE_URL.replace('/api', '')}/uploads/${selectedReview.CustomerId.profilePicture}` : null}
                  sx={{ 
                    width: 50, 
                    height: 50,
                    bgcolor: selectedReview.CustomerId?.profilePicture ? 'transparent' : 'primary.main'
                  }}
                >
                  {!selectedReview.CustomerId?.profilePicture && (
                    selectedReview.CustomerId?.CustomerName ? 
                      selectedReview.CustomerId.CustomerName.charAt(0).toUpperCase() : 
                      <PersonIcon />
                  )}
                </Avatar>
                <Box>
                  <Typography variant="subtitle2" fontWeight="bold" mb={0.5}>
                    Customer: {selectedReview.CustomerId?.CustomerName || 'Anonymous'}
                  </Typography>
                  <Typography variant="body2" sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.5 }}>
                    <PhoneIcon fontSize="small" />
                    {selectedReview.CustomerId?.CustomerMob || 'No mobile'}
                  </Typography>
                  <Typography variant="body2" sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.5 }}>
                    <EmailIcon fontSize="small" />
                    {selectedReview.CustomerId?.CustomerEmail || 'No email'}
                  </Typography>
                </Box>
              </Box>
              
              {/* Review Information */}
              <Box display="flex" alignItems="center" gap={1} mb={1}>
                <Rating value={selectedReview.Rating} readOnly size="small" />
                <Typography variant="body2" fontWeight="bold">
                  {selectedReview.Rating}/5 - {getRatingText(selectedReview.Rating)}
                </Typography>
              </Box>
              {selectedReview.Comment && (
                <Typography variant="body2" sx={{ fontStyle: 'italic', mb: 1 }}>
                  "{selectedReview.Comment}"
                </Typography>
              )}

              {/* Review Images */}
              {selectedReview.Images && selectedReview.Images.length > 0 && (
                <Box mb={2}>
                  <Typography variant="body2" fontWeight="bold" mb={1}>
                    📸 Photos shared by customer:
                  </Typography>
                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                    {selectedReview.Images.map((image, index) => (
                      <img
                        key={index}
                        src={`${API_BASE_URL.replace('/api', '')}/uploads/${image}`}
                        alt={`Review photo ${index + 1}`}
                        style={{
                          width: 80,
                          height: 80,
                          objectFit: 'cover',
                          borderRadius: 4,
                          cursor: 'pointer'
                        }}
                        onClick={() => {
                          window.open(`${API_BASE_URL.replace('/api', '')}/uploads/${image}`, '_blank');
                        }}
                      />
                    ))}
                  </Box>
                </Box>
              )}

              {/* Order Information */}
              {selectedReview.OrderId && (
                <Box mt={2} p={1} bgcolor="white" borderRadius={1}>
                  <Typography variant="subtitle2" fontWeight="bold" mb={1} sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <ReceiptIcon fontSize="small" />
                    Order Information:
                  </Typography>
                  <Typography variant="body2" mb={0.5}>
                    <strong>Order ID:</strong> {selectedReview.OrderId._id?.slice(-8) || 'N/A'}
                  </Typography>
                  <Typography variant="body2" mb={0.5}>
                    <strong>Amount:</strong> ₹{Number(selectedReview.OrderId.TotalAmount || 0).toFixed(2)}
                  </Typography>
                  {selectedReview.OrderId.paymentMethod && (
                    <Typography variant="body2" mb={0.5}>
                      <strong>Payment:</strong> {selectedReview.OrderId.paymentMethod}
                    </Typography>
                  )}
                  {selectedReview.OrderId.OrderStatus && (
                    <Typography variant="body2" mb={0.5}>
                      <strong>Status:</strong> {selectedReview.OrderId.OrderStatus}
                    </Typography>
                  )}
                  {selectedReview.OrderId.orderItems && selectedReview.OrderId.orderItems.length > 0 && (
                    <Box mt={1}>
                      <Typography variant="body2" fontWeight="bold" mb={0.5}>
                        Order Items:
                      </Typography>
                      {selectedReview.OrderId.orderItems.map((item, index) => (
                        <Typography key={index} variant="body2" sx={{ ml: 1 }}>
                          • {item.dishId?.DishName || 'Unknown Dish'} x{item.quantity} (₹{Number(item.price).toFixed(2)})
                        </Typography>
                      ))}
                    </Box>
                  )}
                  {selectedReview.OrderId.deliveryAddress && (
                    <Box mt={1}>
                      <Typography variant="body2" fontWeight="bold" mb={0.5}>
                        Delivery Address:
                      </Typography>
                      <Typography variant="body2" sx={{ ml: 1 }}>
                        {selectedReview.OrderId.deliveryAddress.fullAddress || 
                         `${selectedReview.OrderId.deliveryAddress.street || ''}, ${selectedReview.OrderId.deliveryAddress.city || ''}, ${selectedReview.OrderId.deliveryAddress.state || ''} ${selectedReview.OrderId.deliveryAddress.zipCode || ''}`}
                      </Typography>
                    </Box>
                  )}
                </Box>
              )}

              <Typography variant="body2" color="textSecondary" mt={1}>
                Review Date: {formatDate(selectedReview.ReviewDate)}
              </Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleDeleteReview} color="error" variant="contained">
            Delete
          </Button>
        </DialogActions>
      </Dialog>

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

export default Reviews;
