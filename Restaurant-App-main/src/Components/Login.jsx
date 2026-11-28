import React, { useState } from 'react';
import {
  Box,
  Paper,
  TextField,
  Button,
  Typography,
  Alert,
  CircularProgress,
  Container,
  InputAdornment,
  IconButton
} from '@mui/material';
import { Visibility, VisibilityOff, Lock, Person } from '@mui/icons-material';
import { useNavigate, useLocation } from 'react-router-dom';
import { API_BASE_URL } from '../config.js';

const Login = () => {
  const [formData, setFormData] = useState({
    username: '',
    password: '' 
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const location = useLocation();

  // Show session error if redirected from ProtectedRoute
  React.useEffect(() => {
    if (location.state && location.state.sessionError) {
      setError(location.state.sessionError);
    }
    // Clear error state on navigation
    // eslint-disable-next-line
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear error when user starts typing
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await fetch(`${API_BASE_URL}/admin/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (data.success) {
        // Store admin data and token
        localStorage.setItem('adminToken', data.data.token);
        localStorage.setItem('adminData', JSON.stringify(data.data.admin));
        
        // Navigate to dashboard
        navigate('/');
      } else {
        setError(data.message || 'Login failed');
      }
    } catch (error) {
      console.error('Login error:', error);
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleTogglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  return (
    <Box
      sx={{
        position: 'fixed',
        top: '-50%',
        left: '-50%',
        right: '-50%',
        bottom: '-50%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #0f2027 0%, #203a43 50%, #2c5364 100%)',
        zIndex: 9999,
      }}
    >
      <Paper
        elevation={24}
        sx={{
          padding: { xs: 4, md: 5 },
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          width: '100%',
          maxWidth: 420,
          borderRadius: 4,
          background: 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(10px)',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)'
        }}
      >
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            mb: 4
          }}
        >
          <Box
            sx={{
              backgroundColor: 'primary.main',
              borderRadius: '50%',
              p: 1.5,
              mb: 2,
              boxShadow: '0 4px 12px rgba(25, 118, 210, 0.4)'
            }}
          >
            <Lock sx={{ fontSize: 32, color: 'white' }} />
          </Box>
          <Typography variant="h5" color="primary.main" sx={{ fontWeight: 800, letterSpacing: 0.5, mb: 0.5 }}>
            NEW REGAL PALACE
          </Typography>
          <Typography component="h1" variant="h6" color="text.primary" sx={{ fontWeight: 600 }}>
            Restaurant Portal
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1, textAlign: 'center' }}>
            Enter your credentials to securely access the dashboard.
          </Typography>
        </Box>

        {error && (
          <Alert severity="error" sx={{ width: '100%', mb: 3, borderRadius: 2 }}>
            {error}
          </Alert>
        )}

        <Box component="form" onSubmit={handleSubmit} sx={{ width: '100%' }}>
          <TextField
            margin="normal"
            required
            fullWidth
            id="username"
            label="Username or Email"
            name="username"
            autoComplete="username"
            autoFocus
            value={formData.username}
            onChange={handleInputChange}
            variant="outlined"
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Person color="primary" />
                </InputAdornment>
              ),
              sx: { borderRadius: 2, backgroundColor: 'rgba(0,0,0,0.02)' }
            }}
          />
          <TextField
            margin="normal"
            required
            fullWidth
            name="password"
            label="Password"
            type={showPassword ? 'text' : 'password'}
            id="password"
            autoComplete="current-password"
            value={formData.password}
            onChange={handleInputChange}
            variant="outlined"
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Lock color="primary" />
                </InputAdornment>
              ),
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    aria-label="toggle password visibility"
                    onClick={handleTogglePasswordVisibility}
                    edge="end"
                  >
                    {showPassword ? <VisibilityOff /> : <Visibility />}
                  </IconButton>
                </InputAdornment>
              ),
              sx: { borderRadius: 2, backgroundColor: 'rgba(0,0,0,0.02)' }
            }}
          />
          <Button
            type="submit"
            fullWidth
            variant="contained"
            disableElevation
            sx={{ 
              mt: 4, 
              mb: 2, 
              py: 1.5, 
              borderRadius: 2,
              fontWeight: 700,
              fontSize: '1rem',
              textTransform: 'none',
              background: 'linear-gradient(90deg, #1976d2 0%, #1565c0 100%)',
              transition: 'transform 0.2s ease-in-out, box-shadow 0.2s',
              '&:hover': {
                transform: 'translateY(-2px)',
                boxShadow: '0 6px 20px rgba(21, 101, 192, 0.4)'
              }
            }}
            disabled={loading}
          >
            {loading ? (
              <CircularProgress size={24} color="inherit" />
            ) : (
              'Sign In to Dashboard'
            )}
          </Button>
        </Box>

        <Typography variant="caption" color="text.secondary" sx={{ mt: 3, textAlign: 'center', opacity: 0.8 }}>
          &copy; {new Date().getFullYear()} JC Technology. All rights reserved.
        </Typography>
      </Paper>
    </Box>
  );
};

export default Login; 
