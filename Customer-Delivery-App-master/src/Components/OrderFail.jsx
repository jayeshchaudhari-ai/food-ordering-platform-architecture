import React from 'react';
import { 
  Box, 
  Typography, 
  Button, 
  Card, 
  CardContent, 
  Chip,
  Divider,
  Stack,
  Alert,
  Paper
} from '@mui/material';
import ErrorIcon from '@mui/icons-material/Error';
import RefreshIcon from '@mui/icons-material/Refresh';
import HomeIcon from '@mui/icons-material/Home';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import SupportIcon from '@mui/icons-material/Support';
import { useNavigate, useLocation } from 'react-router-dom';

const OrderFail = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const errorMessage = location.state?.errorMessage || 'Something went wrong while placing your order.';
  const orderData = location.state?.orderData;

  const handleRetryOrder = () => {
    // Navigate back to cart to retry
    navigate('/Cart');
  };

  const handleBackToHome = () => {
    navigate('/');
  };

  const handleContactSupport = () => {
    // You can implement contact support functionality here
    console.log('Contact support clicked');
    // For now, just show an alert
    alert('Please contact our support team at support@foodapp.com or call +91-1234567890');
  };

  const handleViewCart = () => {
    navigate('/Cart');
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
        {/* Error Animation */}
        <Box sx={{ 
          display: 'flex', 
          justifyContent: 'center', 
          mb: 4,
          animation: 'shake 0.8s ease-in-out',
          '@keyframes shake': {
            '0%, 100%': {
              transform: 'translateX(0)',
            },
            '10%, 30%, 50%, 70%, 90%': {
              transform: 'translateX(-5px)',
            },
            '20%, 40%, 60%, 80%': {
              transform: 'translateX(5px)',
            },
          },
        }}>
          <Box sx={{
            width: 120,
            height: 120,
            borderRadius: '50%',
            bgcolor: '#f44336',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 8px 32px rgba(244, 67, 54, 0.3)',
          }}>
            <ErrorIcon sx={{ fontSize: 60, color: 'white' }} />
          </Box>
        </Box>

        {/* Error Message */}
        <Typography variant="h4" sx={{ 
          fontWeight: 700, 
          color: '#d32f2f', 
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
          Order Failed
        </Typography>

        <Typography variant="body1" sx={{ 
          color: '#666', 
          mb: 4,
          animation: 'fadeInUp 0.8s ease-out 0.4s both',
        }}>
          We're sorry, but we couldn't process your order at this time.
        </Typography>

        {/* Error Details Card */}
        <Card sx={{ 
          mb: 4, 
          borderRadius: 3,
          boxShadow: '0 8px 32px rgba(0,0,0,0.1)',
          animation: 'fadeInUp 0.8s ease-out 0.6s both',
        }}>
          <CardContent sx={{ p: 4 }}>
            <Stack spacing={3}>
              {/* Error Alert */}
              <Alert 
                severity="error" 
                sx={{ 
                  textAlign: 'left',
                  '& .MuiAlert-message': {
                    color: '#d32f2f',
                    fontWeight: 500
                  }
                }}
              >
                <Typography variant="body1" sx={{ fontWeight: 600, mb: 1 }}>
                  Error Details:
                </Typography>
                <Typography variant="body2">
                  {errorMessage}
                </Typography>
              </Alert>

              <Divider />

              {/* Possible Solutions */}
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 700, color: '#333', mb: 2 }}>
                  What you can do:
                </Typography>
                <Stack spacing={2}>
                  <Paper sx={{ p: 2, bgcolor: '#fff3e0', border: '1px solid #ffb74d' }}>
                    <Typography variant="body2" sx={{ color: '#e65100', fontWeight: 500 }}>
                      🔄 <strong>Retry:</strong> Try placing your order again
                    </Typography>
                  </Paper>
                  <Paper sx={{ p: 2, bgcolor: '#e3f2fd', border: '1px solid #64b5f6' }}>
                    <Typography variant="body2" sx={{ color: '#1565c0', fontWeight: 500 }}>
                      📞 <strong>Contact Support:</strong> Get help from our team
                    </Typography>
                  </Paper>
                  <Paper sx={{ p: 2, bgcolor: '#f3e5f5', border: '1px solid #ba68c8' }}>
                    <Typography variant="body2" sx={{ color: '#7b1fa2', fontWeight: 500 }}>
                      🛒 <strong>Check Cart:</strong> Review your order details
                    </Typography>
                  </Paper>
                </Stack>
              </Box>

              {/* Order Summary (if available) */}
              {orderData && (
                <>
                  <Divider />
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
                      <Typography variant="h6" sx={{ color: '#1976d2', fontWeight: 700 }}>
                        Total: ₹{Number(orderData.totalAmount || 0).toFixed(2)}
                      </Typography>
                    </Paper>
                  </Box>
                </>
              )}
            </Stack>
          </CardContent>
        </Card>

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
            startIcon={<RefreshIcon />}
            onClick={handleRetryOrder}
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
            Try Again
          </Button>

          <Button
            variant="outlined"
            size="large"
            startIcon={<ShoppingCartIcon />}
            onClick={handleViewCart}
            sx={{
              borderColor: '#ff9800',
              color: '#ff9800',
              fontWeight: 700,
              borderRadius: 2,
              px: 4,
              py: 1.5,
              '&:hover': {
                borderColor: '#f57c00',
                color: '#f57c00',
                bgcolor: 'rgba(255, 152, 0, 0.04)',
                transform: 'translateY(-2px)',
                boxShadow: 2,
              },
              transition: 'all 0.2s ease-in-out'
            }}
          >
            View Cart
          </Button>

          <Button
            variant="outlined"
            size="large"
            startIcon={<SupportIcon />}
            onClick={handleContactSupport}
            sx={{
              borderColor: '#f44336',
              color: '#f44336',
              fontWeight: 700,
              borderRadius: 2,
              px: 4,
              py: 1.5,
              '&:hover': {
                borderColor: '#d32f2f',
                color: '#d32f2f',
                bgcolor: 'rgba(244, 67, 54, 0.04)',
                transform: 'translateY(-2px)',
                boxShadow: 2,
              },
              transition: 'all 0.2s ease-in-out'
            }}
          >
            Contact Support
          </Button>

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
        <Box sx={{ mt: 4, p: 3, bgcolor: '#fff3e0', borderRadius: 2 }}>
          <Typography variant="body2" sx={{ color: '#e65100', textAlign: 'center' }}>
            🔧 <strong>Technical Issue?</strong> This might be a temporary problem. 
            Please try again in a few minutes or contact our support team for assistance.
          </Typography>
        </Box>
      </Box>
    </Box>
  );
};

export default OrderFail; 