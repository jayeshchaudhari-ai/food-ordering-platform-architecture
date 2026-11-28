import React, { useState } from 'react';
import {
  Box,
  Typography,
  TextField,
  Button,
  Card,
  CardContent,
  Alert,
  Grid,
  IconButton,
  Tooltip
} from '@mui/material';
import {
  MyLocation as MyLocationIcon,
  LocationOn as LocationIcon
} from '@mui/icons-material';

const SimpleLocationPicker = ({ 
  onLocationSelect, 
  height = "400px",
  title = "Enter Location Details"
}) => {
  const [formData, setFormData] = useState({
    addressName: '',
    street: '',
    city: '',
    state: '',
    zipCode: '',
    fullAddress: ''
  });
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by this browser');
      return;
    }

    setLoading(true);
    setError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        
        // Create a simple address from coordinates
        const addressData = {
          coordinates: { lat: latitude, lng: longitude },
          fullAddress: `Location at ${latitude.toFixed(6)}, ${longitude.toFixed(6)}`,
          street: 'Current Location',
          city: 'Auto-detected',
          state: 'Auto-detected',
          zipCode: '000000'
        };
        
        setFormData({
          addressName: 'Current Location',
          street: 'Current Location',
          city: 'Auto-detected',
          state: 'Auto-detected',
          zipCode: '000000',
          fullAddress: addressData.fullAddress
        });
        
        onLocationSelect(addressData);
        setLoading(false);
      },
      (error) => {
        console.error('Error getting location:', error);
        setError('Unable to get your current location. Please enter address manually.');
        setLoading(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 300000
      }
    );
  };

  const handleSubmit = () => {
    if (!formData.addressName || !formData.street || !formData.city) {
      setError('Please fill in all required fields');
      return;
    }

    const fullAddress = `${formData.street}, ${formData.city}, ${formData.state} ${formData.zipCode}`.trim();
    
    const addressData = {
      coordinates: { lat: 0, lng: 0 }, // Default coordinates
      fullAddress: formData.fullAddress || fullAddress,
      street: formData.street,
      city: formData.city,
      state: formData.state,
      zipCode: formData.zipCode
    };

    onLocationSelect(addressData);
    setError(null);
  };

  return (
    <Box sx={{ height: height, overflow: 'auto' }}>
      <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
        {title}
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
              Quick Setup
            </Typography>
            <Tooltip title="Use my current location">
              <IconButton
                onClick={getCurrentLocation}
                disabled={loading}
                color="primary"
                size="small"
              >
                {loading ? (
                  <Box sx={{ width: 20, height: 20, border: '2px solid #1976d2', borderTop: '2px solid transparent', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
                ) : (
                  <MyLocationIcon />
                )}
              </IconButton>
            </Tooltip>
          </Box>
          
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Use the location button to auto-detect your location, or fill in the details below.
          </Typography>
        </CardContent>
      </Card>

      <Grid container spacing={2}>
        <Grid item xs={12}>
          <TextField
            fullWidth
            label="Address Name (e.g., Home, Office)"
            value={formData.addressName}
            onChange={(e) => handleInputChange('addressName', e.target.value)}
            placeholder="Enter a name for this address"
            required
          />
        </Grid>

        <Grid item xs={12}>
          <TextField
            fullWidth
            label="Street Address"
            value={formData.street}
            onChange={(e) => handleInputChange('street', e.target.value)}
            placeholder="Enter street address"
            required
          />
        </Grid>

        <Grid item xs={12} sm={6}>
          <TextField
            fullWidth
            label="City"
            value={formData.city}
            onChange={(e) => handleInputChange('city', e.target.value)}
            placeholder="Enter city"
            required
          />
        </Grid>

        <Grid item xs={12} sm={6}>
          <TextField
            fullWidth
            label="State"
            value={formData.state}
            onChange={(e) => handleInputChange('state', e.target.value)}
            placeholder="Enter state"
            required
          />
        </Grid>

        <Grid item xs={12} sm={6}>
          <TextField
            fullWidth
            label="ZIP Code"
            value={formData.zipCode}
            onChange={(e) => handleInputChange('zipCode', e.target.value)}
            placeholder="Enter ZIP code"
            required
          />
        </Grid>

        <Grid item xs={12}>
          <TextField
            fullWidth
            label="Full Address (Optional)"
            value={formData.fullAddress}
            onChange={(e) => handleInputChange('fullAddress', e.target.value)}
            placeholder="Enter complete address if different from above"
            multiline
            rows={2}
          />
        </Grid>

        <Grid item xs={12}>
          <Button
            variant="contained"
            fullWidth
            onClick={handleSubmit}
            startIcon={<LocationIcon />}
            sx={{ mt: 1 }}
          >
            Save Address
          </Button>
        </Grid>
      </Grid>
    </Box>
  );
};

export default SimpleLocationPicker; 