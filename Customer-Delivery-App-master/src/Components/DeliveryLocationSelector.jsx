import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Button,
  Alert,
  Grid,
  Chip,
  Accordion,
  AccordionSummary,
  AccordionDetails
} from '@mui/material';
import {
  LocationOn as LocationIcon,
  Restaurant as RestaurantIcon,
  DeliveryDining as DeliveryIcon,
  ExpandMore as ExpandMoreIcon,
  Settings as SettingsIcon,
  CheckCircle as CheckCircleIcon,
  Cancel as CancelIcon
} from '@mui/icons-material';
import AlternativeMapComponent from './AlternativeMapComponent';
import RestaurantLocationConfig from './RestaurantLocationConfig';
import { 
  getRestaurantLocation, 
  getRestaurantName, 
  getRestaurantAddress,
  validateDeliveryZone,
  getRestaurantDeliveryRadius
} from '../utils/restaurantUtils';

const DeliveryLocationSelector = ({ onLocationSelect, selectedLocation = null }) => {
  const [deliveryLocation, setDeliveryLocation] = useState(selectedLocation);
  const [showMap, setShowMap] = useState(false);
  const [restaurantLocation, setRestaurantLocation] = useState(getRestaurantLocation());
  const [restaurantName, setRestaurantName] = useState(getRestaurantName());
  const [restaurantAddress, setRestaurantAddress] = useState(getRestaurantAddress());
  const [deliveryRadius, setDeliveryRadius] = useState(getRestaurantDeliveryRadius());
  const [zoneValidation, setZoneValidation] = useState(null);

  // Update restaurant location from settings
  useEffect(() => {
    const updateRestaurantData = () => {
      setRestaurantLocation(getRestaurantLocation());
      setRestaurantName(getRestaurantName());
      setRestaurantAddress(getRestaurantAddress());
      setDeliveryRadius(getRestaurantDeliveryRadius());
    };

    // Update immediately
    updateRestaurantData();

    // Update every 30 seconds to sync with restaurant dashboard changes
    const interval = setInterval(updateRestaurantData, 30000);

    return () => clearInterval(interval);
  }, []);

  // Validate delivery zone when location changes
  useEffect(() => {
    if (deliveryLocation && deliveryLocation.coordinates) {
      const validation = validateDeliveryZone(
        deliveryLocation.coordinates, 
        restaurantLocation, 
        deliveryRadius
      );
      setZoneValidation(validation);
    } else {
      setZoneValidation(null);
    }
  }, [deliveryLocation, restaurantLocation, deliveryRadius]);

  // Default center location (Jalgaon area)
  const defaultCenter = restaurantLocation;

  const handleLocationSelect = (locationData) => {
    setDeliveryLocation(locationData);
    onLocationSelect(locationData);
  };

  const getZoneValidationColor = () => {
    if (!zoneValidation) return 'default';
    return zoneValidation.isWithinZone ? 'success' : 'error';
  };

  const getZoneValidationIcon = () => {
    if (!zoneValidation) return null;
    return zoneValidation.isWithinZone ? <CheckCircleIcon /> : <CancelIcon />;
  };

  return (
    <Box sx={{ p: 2 }}>
      <Typography variant="h5" sx={{ mb: 3, fontWeight: 600 }}>
        <LocationIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
        Delivery Location
      </Typography>

      <Grid container spacing={3}>
        {/* Restaurant Information */}
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <RestaurantIcon sx={{ mr: 1, color: 'primary.main' }} />
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                  {restaurantName}
                </Typography>
              </Box>
              
              <Typography variant="body2" sx={{ mb: 1 }}>
                <LocationIcon sx={{ mr: 1, fontSize: 16, verticalAlign: 'middle' }} />
                {restaurantAddress.street}, {restaurantAddress.city}
              </Typography>
              
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                {restaurantAddress.state} {restaurantAddress.zipCode}
              </Typography>

              <Chip 
                label={`Delivery Radius: ${deliveryRadius} km`}
                color="primary"
                variant="outlined"
                size="small"
              />
            </CardContent>
          </Card>

          {/* Delivery Zone Information */}
          <Card sx={{ mt: 2 }}>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
                <DeliveryIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
                Delivery Zone
              </Typography>
              
              <Accordion>
                <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                  <Typography variant="subtitle2">
                    How does delivery zone work?
                  </Typography>
                </AccordionSummary>
                <AccordionDetails>
                  <Typography variant="body2" color="text.secondary">
                    We deliver within a {deliveryRadius} km radius from our restaurant location. 
                    Select your delivery address on the map to check if it's within our delivery zone.
                  </Typography>
                </AccordionDetails>
              </Accordion>
            </CardContent>
          </Card>
        </Grid>

        {/* Map and Location Selection */}
        <Grid item xs={12} md={8}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                  Select Delivery Location
                </Typography>
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<LocationIcon />}
                  onClick={() => setShowMap(!showMap)}
                >
                  {showMap ? 'Hide Map' : 'Show Map'}
                </Button>
              </Box>

              {showMap ? (
                <AlternativeMapComponent
                  restaurantLocation={restaurantLocation}
                  restaurantName={restaurantName}
                  onLocationSelect={handleLocationSelect}
                  height="400px"
                  showLocationButton={true}
                  allowLocationSelection={true}
                  showRestaurantMarker={true}
                  initialLocation={defaultCenter}
                />
              ) : (
                <Box sx={{ 
                  height: 200, 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center',
                  bgcolor: '#f5f5f5',
                  borderRadius: 1
                }}>
                  <Typography variant="body2" color="text.secondary">
                    Click "Show Map" to select your delivery location
                  </Typography>
                </Box>
              )}

              {/* Delivery Zone Validation */}
              {zoneValidation && (
                <Box sx={{ mt: 2 }}>
                  <Alert 
                    severity={zoneValidation.isWithinZone ? 'success' : 'error'}
                    icon={getZoneValidationIcon()}
                    sx={{ 
                      display: 'flex', 
                      alignItems: 'center',
                      '& .MuiAlert-message': {
                        flex: 1
                      }
                    }}
                  >
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                      <Typography variant="body2">
                        {zoneValidation.message}
                      </Typography>
                      {zoneValidation.isWithinZone && (
                        <Chip 
                          label={`${zoneValidation.distance} km`}
                          color="success"
                          size="small"
                          variant="outlined"
                        />
                      )}
                    </Box>
                  </Alert>
                </Box>
              )}

              {/* Selected Location Display */}
              {deliveryLocation && (
                <Box sx={{ mt: 2, p: 2, bgcolor: '#f8f9fa', borderRadius: 1 }}>
                  <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>
                    Selected Location:
                  </Typography>
                  <Typography variant="body2" sx={{ mb: 1 }}>
                    {deliveryLocation.fullAddress || 'Location selected'}
                  </Typography>
                  {deliveryLocation.coordinates && (
                    <Typography variant="body2" color="text.secondary">
                      Coordinates: {deliveryLocation.coordinates.lat.toFixed(6)}, {deliveryLocation.coordinates.lng.toFixed(6)}
                    </Typography>
                  )}
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Instructions */}
      <Card sx={{ mt: 3 }}>
        <CardContent>
          <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
            <SettingsIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
            How to Select Your Delivery Location
          </Typography>
          
          <Grid container spacing={2}>
            <Grid item xs={12} md={4}>
              <Box sx={{ textAlign: 'center', p: 2 }}>
                <LocationIcon sx={{ fontSize: 40, color: 'primary.main', mb: 1 }} />
                <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                  Step 1: Show Map
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Click the "Show Map" button to open the interactive map
                </Typography>
              </Box>
            </Grid>
            
            <Grid item xs={12} md={4}>
              <Box sx={{ textAlign: 'center', p: 2 }}>
                <DeliveryIcon sx={{ fontSize: 40, color: 'primary.main', mb: 1 }} />
                <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                  Step 2: Select Location
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Click anywhere on the map to set your delivery location
                </Typography>
              </Box>
            </Grid>
            
            <Grid item xs={12} md={4}>
              <Box sx={{ textAlign: 'center', p: 2 }}>
                <CheckCircleIcon sx={{ fontSize: 40, color: 'primary.main', mb: 1 }} />
                <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                  Step 3: Confirm Zone
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Check if your location is within our delivery zone
                </Typography>
              </Box>
            </Grid>
          </Grid>
        </CardContent>
      </Card>
    </Box>
  );
};

export default DeliveryLocationSelector; 