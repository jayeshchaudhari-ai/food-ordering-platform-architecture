import React from 'react';
import {
  Box,
  Typography,
  Button,
  Alert,
  Card,
  CardContent,
  Grid
} from '@mui/material';
import {
  LocationOn as LocationIcon,
  Restaurant as RestaurantIcon,
  Warning as WarningIcon
} from '@mui/icons-material';

const MapFallback = ({ 
  restaurantLocation, 
  restaurantName = "New Regal Palace",
  onLocationSelect,
  height = "400px"
}) => {
  const handleManualLocation = () => {
    // For now, just show a message
    alert('Please disable your ad blocker and refresh the page to use the interactive map.');
  };

  return (
    <Box sx={{ height: height, position: 'relative' }}>
      {/* Ad Blocker Warning */}
      <Alert 
        severity="warning" 
        icon={<WarningIcon />}
        sx={{ mb: 2 }}
      >
        <Typography variant="body2">
          <strong>Ad Blocker Detected:</strong> Google Maps is being blocked by your ad blocker or browser extension.
        </Typography>
        <Typography variant="body2" sx={{ mt: 1 }}>
          To use the interactive map, please:
        </Typography>
        <Box component="ul" sx={{ mt: 1, pl: 2 }}>
          <Typography component="li" variant="body2">
            Disable ad blockers for this site
          </Typography>
          <Typography component="li" variant="body2">
            Refresh the page
          </Typography>
        </Box>
      </Alert>

      {/* Restaurant Location Display */}
      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
            <RestaurantIcon color="error" />
            <Typography variant="h6" sx={{ color: '#d32f2f', fontWeight: 600 }}>
              {restaurantName}
            </Typography>
          </Box>
          
          <Typography variant="body2" color="text.secondary" gutterBottom>
            📍 Jalgaon, Maharashtra, India
          </Typography>
          
          <Typography variant="caption" color="text.secondary">
            Coordinates: {restaurantLocation?.lat?.toFixed(4)}, {restaurantLocation?.lng?.toFixed(4)}
          </Typography>
        </CardContent>
      </Card>

      {/* Manual Location Selection */}
      <Card>
        <CardContent>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
            <LocationIcon color="primary" />
            <Typography variant="h6" sx={{ color: '#1976d2', fontWeight: 600 }}>
              Delivery Location
            </Typography>
          </Box>
          
          <Typography variant="body2" color="text.secondary" gutterBottom>
            Please disable your ad blocker to select your delivery location on the interactive map.
          </Typography>
          
          <Button
            variant="outlined"
            startIcon={<LocationIcon />}
            onClick={handleManualLocation}
            sx={{ mt: 2 }}
          >
            Enable Interactive Map
          </Button>
        </CardContent>
      </Card>

      {/* Instructions */}
      <Alert severity="info" sx={{ mt: 2 }}>
        <Typography variant="body2">
          <strong>How to disable ad blocker:</strong>
        </Typography>
        <Typography variant="body2" sx={{ mt: 1 }}>
          1. Click on your ad blocker extension icon
        </Typography>
        <Typography variant="body2">
          2. Select "Disable for this site" or "Allow on this site"
        </Typography>
        <Typography variant="body2">
          3. Refresh the page
        </Typography>
      </Alert>
    </Box>
  );
};

export default MapFallback; 