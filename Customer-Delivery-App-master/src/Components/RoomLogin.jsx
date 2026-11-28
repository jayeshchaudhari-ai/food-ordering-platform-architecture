import React, { useState } from 'react';
import { Box, Typography, TextField, Button, Paper, CircularProgress, Container, Fade } from '@mui/material';
import { useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import { API_BASE_URL } from '../config';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import RoomPreferencesIcon from '@mui/icons-material/RoomPreferences';

const RoomLogin = () => {
  const [mobileNumber, setMobileNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [guestDetails, setGuestDetails] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const isCheckout = searchParams.get('checkout') === 'true';

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!mobileNumber) {
      setError('Please enter your mobile number');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await axios.post(`${API_BASE_URL}/room-guests/validate`, {
        mobileNumber
      });

      if (response.data.success) {
        // Save room session info to localStorage
        localStorage.setItem('roomSession', JSON.stringify({
          isRoomOrder: true,
          roomNumber: response.data.guest.roomNumber,
          guestMobile: mobileNumber,
          guestName: response.data.guest.customerName,
          checkInTime: response.data.guest.checkInTime
        }));
        
        // Show welcome screen before redirect
        setGuestDetails(response.data.guest);
        setTimeout(() => {
          navigate('/');
        }, 3000); // redirect after 3 seconds
      }
    } catch (err) {
      console.error('Validation error:', err);
      setError(err.response?.data?.message || 'No active check-in found for this mobile number.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="sm" sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Paper elevation={4} sx={{ p: 4, width: '100%', borderRadius: 4, textAlign: 'center', background: 'linear-gradient(180deg, #ffffff 0%, #f3f8ff 100%)' }}>
        
        {isCheckout ? (
          <Fade in={isCheckout}>
            <Box sx={{ py: 4 }}>
              <Box sx={{ fontSize: 70, mb: 2 }}>👋</Box>
              <Typography variant="h4" sx={{ fontWeight: 800, color: '#1976d2', mb: 2 }}>
                Thank You for Your Visit!
              </Typography>
              <Typography variant="body1" sx={{ color: 'text.secondary', fontWeight: 500, mb: 4 }}>
                Your room session has ended. We hope you had a wonderful stay and enjoyed our room service.
              </Typography>
              <Button 
                variant="outlined" 
                onClick={() => navigate('/room-order')}
                sx={{ borderRadius: 2, fontWeight: 600 }}
              >
                Scan Another QR
              </Button>
            </Box>
          </Fade>
        ) : !guestDetails ? (
          <Fade in={!guestDetails}>
            <Box>
              <RoomPreferencesIcon sx={{ fontSize: 60, color: '#1976d2', mb: 2 }} />
              <Typography variant="h4" sx={{ fontWeight: 800, mb: 1, color: '#1976d2' }}>
                Room Service
              </Typography>
              <Typography variant="subtitle1" sx={{ mb: 4, color: 'text.secondary', fontWeight: 500 }}>
                Please enter the mobile number used at check-in
              </Typography>

              {error && (
                <Box sx={{ mb: 3, p: 2, bgcolor: '#ffebee', color: '#c62828', borderRadius: 2, fontWeight: 500 }}>
                  {error}
                </Box>
              )}

              <form onSubmit={handleLogin}>
                <TextField
                  fullWidth
                  label="Mobile Number"
                  variant="outlined"
                  margin="normal"
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value)}
                  required
                  type="tel"
                  autoComplete="tel"
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      borderRadius: 2,
                      bgcolor: 'white'
                    }
                  }}
                />
                
                <Button
                  type="submit"
                  fullWidth
                  variant="contained"
                  color="primary"
                  size="large"
                  disabled={loading}
                  sx={{ 
                    mt: 4, mb: 2, py: 1.5, 
                    borderRadius: 3, 
                    fontSize: '1.1rem', 
                    fontWeight: 700,
                    textTransform: 'none',
                    boxShadow: '0 4px 14px 0 rgba(25, 118, 210, 0.39)'
                  }}
                >
                  {loading ? <CircularProgress size={24} color="inherit" /> : 'Enter Menu'}
                </Button>
              </form>
            </Box>
          </Fade>
        ) : (
          <Fade in={!!guestDetails}>
            <Box sx={{ py: 4 }}>
              <VerifiedUserIcon sx={{ fontSize: 80, color: '#4caf50', mb: 2 }} />
              <Typography variant="h4" sx={{ fontWeight: 800, color: '#2e7d32', mb: 1 }}>
                Welcome, {guestDetails.customerName}!
              </Typography>
              <Typography variant="h6" sx={{ color: '#1565c0', fontWeight: 600, mb: 3 }}>
                Room {guestDetails.roomNumber}
              </Typography>
              <Typography variant="body1" sx={{ color: 'text.secondary', fontWeight: 500 }}>
                Loading your exclusive dining menu...
              </Typography>
              <CircularProgress size={30} sx={{ mt: 4, color: '#1976d2' }} />
            </Box>
          </Fade>
        )}
      </Paper>
    </Container>
  );
};

export default RoomLogin;
