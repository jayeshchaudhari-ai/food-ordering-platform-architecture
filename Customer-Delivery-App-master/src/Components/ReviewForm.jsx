import {
  Box,
  Button,
  Card,
  CardContent,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Rating,
  TextField,
  Typography,
  IconButton,
  Snackbar,
  Alert,
  CircularProgress,
  Chip,
  Paper,
  Divider,
  Grid,
  Avatar
} from '@mui/material';
import React, { useState } from 'react';
import StarIcon from '@mui/icons-material/Star';
import CloseIcon from '@mui/icons-material/Close';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';
import DeleteIcon from '@mui/icons-material/Delete';
import RestaurantIcon from '@mui/icons-material/Restaurant';
import api from '../utils/axiosConfig';

const ReviewForm = ({ open, onClose, order, onReviewSubmitted }) => {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [images, setImages] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [loading, setLoading] = useState(false);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success'
  });

  const handleImageUpload = (event) => {
    const files = Array.from(event.target.files);
    const validFiles = files.filter(file => 
      file.type.startsWith('image/') && file.size <= 5 * 1024 * 1024 // 5MB limit
    );

    if (validFiles.length + images.length > 3) {
      setSnackbar({
        open: true,
        message: 'Maximum 3 images allowed',
        severity: 'warning'
      });
      return;
    }

    setImages(prev => [...prev, ...validFiles]);

    // Create previews
    validFiles.forEach(file => {
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreviews(prev => [...prev, { file, preview: e.target.result }]);
      };
      reader.readAsDataURL(file);
    });
  };

  const removeImage = (index) => {
    setImages(prev => prev.filter((_, i) => i !== index));
    setImagePreviews(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    if (rating === 0) {
      setSnackbar({
        open: true,
        message: 'Please select a rating',
        severity: 'warning'
      });
      return;
    }

    if (!comment.trim()) {
      setSnackbar({
        open: true,
        message: 'Please write a comment',
        severity: 'warning'
      });
      return;
    }

    try {
      setLoading(true);

      const formData = new FormData();
      formData.append('Rating', rating);
      formData.append('Comment', comment.trim());
      formData.append('CustomerId', order.customerId._id);
      formData.append('OrderId', order._id);

      // Append images
      images.forEach((image, index) => {
        formData.append('images', image);
      });

      console.log('Submitting review with data:', {
        Rating: rating,
        Comment: comment.trim(),
        CustomerId: order.customerId._id,
        OrderId: order._id,
        imagesCount: images.length
      });

      console.log('API Base URL:', api.defaults.baseURL);
      console.log('Full URL will be:', `${api.defaults.baseURL}/reviews/addReview`);

      const response = await api.post('/reviews/addReview', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      console.log('Review submission response:', response.data);

      setSnackbar({
        open: true,
        message: response.data.message || 'Review submitted successfully!',
        severity: 'success'
      });

      // Reset form
      setRating(0);
      setComment('');
      setImages([]);
      setImagePreviews([]);

      // Close dialog after a short delay
      setTimeout(() => {
        onClose();
        if (onReviewSubmitted) {
          onReviewSubmitted();
        }
      }, 1500);

    } catch (error) {
      console.error('Error submitting review:', error);
      
      let errorMessage = 'Error submitting review';
      
      if (error.response) {
        // Server responded with error status
        if (error.response.data && error.response.data.message) {
          errorMessage = error.response.data.message;
        } else if (error.response.status === 409) {
          errorMessage = 'You have already reviewed this order';
        } else if (error.response.status === 400) {
          errorMessage = 'Please check your review details and try again';
        } else if (error.response.status === 500) {
          errorMessage = 'Server error. Please try again later';
        }
      } else if (error.request) {
        // Network error
        errorMessage = 'Network error. Please check your connection';
      }
      
      setSnackbar({
        open: true,
        message: errorMessage,
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    if (!loading) {
      setRating(0);
      setComment('');
      setImages([]);
      setImagePreviews([]);
      onClose();
    }
  };

  // Test function to verify API connection
  const testApiConnection = async () => {
    try {
      console.log('Testing API connection...');
      const response = await api.get('/reviews/test');
      console.log('API test response:', response.data);
      setSnackbar({
        open: true,
        message: 'API connection successful: ' + response.data.message,
        severity: 'success'
      });
    } catch (error) {
      console.error('API test failed:', error);
      setSnackbar({
        open: true,
        message: 'API connection failed: ' + error.message,
        severity: 'error'
      });
    }
  };

  const getRatingText = (rating) => {
    if (rating === 5) return 'Excellent';
    if (rating === 4) return 'Very Good';
    if (rating === 3) return 'Good';
    if (rating === 2) return 'Fair';
    if (rating === 1) return 'Poor';
    return 'Select Rating';
  };

  const getRatingColor = (rating) => {
    if (rating >= 4) return 'success';
    if (rating >= 3) return 'warning';
    if (rating >= 1) return 'error';
    return 'default';
  };

  return (
    <>
      <Dialog 
        open={open} 
        onClose={handleClose}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 3,
            background: 'rgba(255,255,255,0.95)',
            backdropFilter: 'blur(10px)'
          }
        }}
      >
        <DialogTitle sx={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center',
          pb: 1
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <RestaurantIcon color="primary" />
            <Typography variant="h6" fontWeight="bold">
              Rate Your Order
            </Typography>
          </Box>
          <IconButton onClick={handleClose} disabled={loading}>
            <CloseIcon />
          </IconButton>
        </DialogTitle>

        <DialogContent>
          {order && (
            <Box>
              {/* Order Info */}
              <Paper elevation={1} sx={{ p: 2, mb: 3, bgcolor: 'grey.50' }}>
                <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                  Order #{order._id ? order._id.slice(-5).toUpperCase() : 'Unknown'}
                </Typography>
                <Typography variant="body2" fontWeight="medium">
                  {order.orderItems?.map((item, index) => 
                    `${item.quantity} × ${item.dishId?.DishName || 'Unknown'}`
                  ).join(', ')}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Delivered on {new Date(order.OrderDate).toLocaleDateString()}
                </Typography>
              </Paper>

              {/* Rating Section */}
              <Box sx={{ mb: 3 }}>
                <Typography variant="h6" gutterBottom>
                  How was your experience?
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
                  <Rating
                    value={rating}
                    onChange={(event, newValue) => setRating(newValue)}
                    size="large"
                    sx={{ fontSize: '2rem' }}
                  />
                  <Chip 
                    label={getRatingText(rating)}
                    color={getRatingColor(rating)}
                    variant="outlined"
                    sx={{ fontWeight: 'bold' }}
                  />
                </Box>
                <Typography variant="body2" color="text.secondary">
                  Tap the stars to rate your experience
                </Typography>
              </Box>

              <Divider sx={{ my: 2 }} />

              {/* Comment Section */}
              <Box sx={{ mb: 3 }}>
                <Typography variant="h6" gutterBottom>
                  Share your thoughts
                </Typography>
                <TextField
                  fullWidth
                  multiline
                  rows={4}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Tell us about your experience with the food, delivery, and service..."
                  variant="outlined"
                  inputProps={{ maxLength: 500 }}
                  helperText={`${comment.length}/500 characters`}
                />
              </Box>

              {/* Image Upload Section */}
              <Box sx={{ mb: 3 }}>
                <Typography variant="h6" gutterBottom>
                  Add Photos (Optional)
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  Share photos of your food or experience (max 3 images, 5MB each)
                </Typography>

                {/* Image Upload Button */}
                {imagePreviews.length < 3 && (
                  <Button
                    variant="outlined"
                    component="label"
                    startIcon={<PhotoCameraIcon />}
                    sx={{ mb: 2 }}
                  >
                    Upload Images
                    <input
                      type="file"
                      hidden
                      multiple
                      accept="image/*"
                      onChange={handleImageUpload}
                    />
                  </Button>
                )}

                {/* Image Previews */}
                {imagePreviews.length > 0 && (
                  <Grid container spacing={2}>
                    {imagePreviews.map((preview, index) => (
                      <Grid item xs={4} key={index}>
                        <Card sx={{ position: 'relative' }}>
                          <CardContent sx={{ p: 1 }}>
                            <img
                              src={preview.preview}
                              alt={`Preview ${index + 1}`}
                              style={{
                                width: '100%',
                                height: 100,
                                objectFit: 'cover',
                                borderRadius: 4
                              }}
                            />
                            <IconButton
                              size="small"
                              sx={{
                                position: 'absolute',
                                top: 4,
                                right: 4,
                                bgcolor: 'rgba(0,0,0,0.5)',
                                color: 'white',
                                '&:hover': { bgcolor: 'rgba(0,0,0,0.7)' }
                              }}
                              onClick={() => removeImage(index)}
                            >
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </CardContent>
                        </Card>
                      </Grid>
                    ))}
                  </Grid>
                )}
              </Box>
            </Box>
          )}
        </DialogContent>

        <DialogActions sx={{ p: 3, pt: 0 }}>
          <Button 
            onClick={handleClose} 
            disabled={loading}
            variant="outlined"
          >
            Cancel
          </Button>
          
          <Button
            onClick={handleSubmit}
            disabled={loading || rating === 0 || !comment.trim()}
            variant="contained"
            startIcon={loading ? <CircularProgress size={20} /> : <StarIcon />}
            sx={{
              bgcolor: '#60b246',
              '&:hover': { bgcolor: '#4a9e3f' },
              '&:disabled': { bgcolor: 'grey.400' }
            }}
          >
            {loading ? 'Submitting...' : 'Submit Review'}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Alert 
          onClose={() => setSnackbar({ ...snackbar, open: false })} 
          severity={snackbar.severity}
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </>
  );
};

export default ReviewForm;