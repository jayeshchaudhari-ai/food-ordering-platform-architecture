import React, { useState } from 'react';
import {
  Box,
  Typography,
  TextField,
  Button,
  Card,
  CardContent,
  Alert,
  Grid
} from '@mui/material';
import {
  LocationOn as LocationIcon,
  Restaurant as RestaurantIcon,
  Save as SaveIcon
} from '@mui/icons-material';

const RestaurantLocationConfig = ({ 
  onLocationChange, 
  currentLocation = { lat: 21.0071508, lng: 75.5636067 }, // New Regal Palace, Jalgaon
  restaurantName = "New Regal Palace"
}) => {
  const [location, setLocation] = useState(currentLocation);
  const [restaurantNameInput, setRestaurantNameInput] = useState(restaurantName);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleLatChange = (e) => {
    const lat = parseFloat(e.target.value);
    if (isNaN(lat) || lat < -90 || lat > 90) {
      setError('Latitude must be between -90 and 90');
      return;
    }
    setLocation(prev => ({ ...prev, lat }));
    setError('');
  };

  const handleLngChange = (e) => {
    const lng = parseFloat(e.target.value);
    if (isNaN(lng) || lng < -180 || lng > 180) {
      setError('Longitude must be between -180 and 180');
      return;
    }
    setLocation(prev => ({ ...prev, lng }));
    setError('');
  };

  const handleSave = () => {
    if (!location.lat || !location.lng) {
      setError('Please enter valid coordinates');
      return;
    }
    
    onLocationChange({
      location,
      restaurantName: restaurantNameInput
    });
    
    setSuccess('Restaurant location updated successfully!');
    setError('');
    
    // Clear success message after 3 seconds
    setTimeout(() => setSuccess(''), 3000);
  };

  const presetLocations = [
    {
      name: 'Mumbai (Current)',
      location: { lat: 19.0760, lng: 72.8777 },
      description: 'New Regal Palace, Mumbai'
    },
    {
      name: 'Jalgaon',
      location: { lat: 21.0071508, lng: 75.5636067 },
      description: 'Jalgaon, Maharashtra'
    },
    {
      name: 'Pune',
      location: { lat: 18.5204, lng: 73.8567 },
      description: 'Pune, Maharashtra'
    },
    {
      name: 'Nagpur',
      location: { lat: 21.1458, lng: 79.0882 },
      description: 'Nagpur, Maharashtra'
    }
  ];

  const applyPreset = (preset) => {
    setLocation(preset.location);
    setRestaurantNameInput(preset.name);
    setError('');
  };

  return (
    <Card sx={{ mb: 2 }}>
      <CardContent>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
          <RestaurantIcon color="primary" />
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            Restaurant Location Configuration
          </Typography>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {success && (
          <Alert severity="success" sx={{ mb: 2 }}>
            {success}
          </Alert>
        )}

        <Grid container spacing={2}>
          <Grid item xs={12} md={6}>
            <TextField
              fullWidth
              label="Restaurant Name"
              value={restaurantNameInput}
              onChange={(e) => setRestaurantNameInput(e.target.value)}
              sx={{ mb: 2 }}
            />
            
            <TextField
              fullWidth
              label="Latitude"
              type="number"
              value={location.lat}
              onChange={handleLatChange}
              inputProps={{ step: 0.0001, min: -90, max: 90 }}
              sx={{ mb: 2 }}
            />
            
            <TextField
              fullWidth
              label="Longitude"
              type="number"
              value={location.lng}
              onChange={handleLngChange}
              inputProps={{ step: 0.0001, min: -180, max: 180 }}
              sx={{ mb: 2 }}
            />

            <Button
              variant="contained"
              startIcon={<SaveIcon />}
              onClick={handleSave}
              fullWidth
            >
              Update Restaurant Location
            </Button>
          </Grid>

          <Grid item xs={12} md={6}>
            <Typography variant="subtitle2" gutterBottom>
              Quick Preset Locations:
            </Typography>
            
            {presetLocations.map((preset, index) => (
              <Button
                key={index}
                variant="outlined"
                size="small"
                startIcon={<LocationIcon />}
                onClick={() => applyPreset(preset)}
                sx={{ 
                  mb: 1, 
                  mr: 1,
                  textTransform: 'none',
                  justifyContent: 'flex-start',
                  textAlign: 'left'
                }}
                fullWidth
              >
                <Box>
                  <Typography variant="body2" sx={{ fontWeight: 500 }}>
                    {preset.name}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {preset.description}
                  </Typography>
                </Box>
              </Button>
            ))}
          </Grid>
        </Grid>

        <Box sx={{ mt: 2, p: 2, bgcolor: '#f5f5f5', borderRadius: 1 }}>
          <Typography variant="caption" color="text.secondary">
            <strong>Current Coordinates:</strong> {location.lat.toFixed(4)}, {location.lng.toFixed(4)}
          </Typography>
        </Box>
      </CardContent>
    </Card>
  );
};

export default RestaurantLocationConfig; 