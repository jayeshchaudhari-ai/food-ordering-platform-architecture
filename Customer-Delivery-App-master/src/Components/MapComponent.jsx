import React, { useState, useCallback, useEffect } from 'react';
import { GoogleMap, LoadScript, InfoWindow, Autocomplete } from '@react-google-maps/api';
import AdvancedMarker from './AdvancedMarker'; // [NEW]
import {
  Box,
  Button,
  Typography,
  CircularProgress,
  Alert,
  IconButton,
  Tooltip
} from '@mui/material';
import MyLocationIcon from '@mui/icons-material/MyLocation';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import RestaurantIcon from '@mui/icons-material/Restaurant';
import { GOOGLE_MAPS_API_KEY, GOOGLE_MAPS_MAP_ID } from '../config'; // [NEW]
import { loadGoogleMaps, isGoogleMapsLoaded } from '../utils/googleMapsLoader';

const MapComponent = ({
  onLocationSelect,
  initialLocation = { lat: 21.0071508, lng: 75.5636067 }, // New Regal Palace, Jalgaon
  height = "400px",
  showLocationButton = true,
  allowLocationSelection = true,
  restaurantLocation = null, // New prop for restaurant location
  restaurantName = "", // New prop for restaurant name
  showRestaurantMarker = true // New prop to control restaurant marker visibility
}) => {
  const [map, setMap] = useState(null);
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [marker, setMarker] = useState(null);
  const [infoWindow, setInfoWindow] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [address, setAddress] = useState('');
  const [mapLoadError, setMapLoadError] = useState(null);
  const [isGoogleMapsLoaded, setIsGoogleMapsLoaded] = useState(false);
  const [loadScriptError, setLoadScriptError] = useState(null);
  const [scriptLoading, setScriptLoading] = useState(true);
  const [autocomplete, setAutocomplete] = useState(null);

  // Get API key from config
  const apiKey = GOOGLE_MAPS_API_KEY;
  const mapId = GOOGLE_MAPS_MAP_ID;

  // Debug API key on component mount
  useEffect(() => {
    console.log('🔍 MapComponent Debug:');
    console.log('VITE_GOOGLE_MAPS_API_KEY:', apiKey ? 'SET' : 'NOT_SET');
    console.log('API Key length:', apiKey ? apiKey.length : 0);
    console.log('API Key starts with AIza:', apiKey ? apiKey.startsWith('AIza') : false);
  }, [apiKey]);

  const mapContainerStyle = {
    width: '100%',
    height: height,
    borderRadius: '12px',
    overflow: 'hidden'
  };

  // Use restaurant location as center if provided, otherwise use initialLocation
  const defaultCenter = restaurantLocation || initialLocation;

  const onMapLoad = useCallback((map) => {
    console.log('✅ Google Maps loaded successfully');
    setMap(map);
    setMapLoadError(null);
    setIsGoogleMapsLoaded(true);
    setScriptLoading(false);

    // If restaurant location is provided, center the map on it
    if (restaurantLocation) {
      map.panTo(restaurantLocation);
      map.setZoom(15);
    } else {
      // Set a reasonable default zoom
      map.setZoom(12);
    }
  }, [restaurantLocation]);

  const onMapError = useCallback((error) => {
    console.error('❌ Google Maps load error:', error);
    setMapLoadError('Failed to load Google Maps. This might be due to an ad blocker or network issues.');
    setScriptLoading(false);
  }, []);

  const onLoadScriptError = useCallback((error) => {
    console.error('❌ LoadScript error:', error);
    setLoadScriptError('Failed to load Google Maps script. Please check your internet connection and try again.');
    setScriptLoading(false);
  }, []);

  const onLoadScriptLoad = useCallback(() => {
    console.log('✅ LoadScript loaded successfully');
    // Don't set scriptLoading to false here, wait for map to load
  }, []);

  // Timeout to prevent infinite loading
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (scriptLoading && !isGoogleMapsLoaded && !loadScriptError && !mapLoadError) {
        console.log('⚠️ Map loading timeout - forcing error state');
        setLoadScriptError('Map loading timed out. Please check your internet connection and try again.');
        setScriptLoading(false);
      }
    }, 10000); // Reduced to 10 second timeout

    return () => clearTimeout(timeout);
  }, [scriptLoading, isGoogleMapsLoaded, loadScriptError, mapLoadError]);

  // Additional safety check to prevent infinite loading
  useEffect(() => {
    if (isGoogleMapsLoaded) {
      setScriptLoading(false);
    }
  }, [isGoogleMapsLoaded]);

  const onMapClick = useCallback((event) => {
    if (!allowLocationSelection) return;

    const lat = event.latLng.lat();
    const lng = event.latLng.lng();

    // Clear previous location data before setting new one
    setSelectedLocation(null);
    setMarker(null);
    setInfoWindow(null);
    setAddress('');

    // Set new location data
    setSelectedLocation({ lat, lng });
    setMarker({ lat, lng });
    setInfoWindow({ lat, lng });

    // Reverse geocode to get address
    reverseGeocode(lat, lng);
  }, [allowLocationSelection]);

  // Handler for when a place is selected from autocomplete
  const onPlaceChanged = () => {
    if (autocomplete) {
      const place = autocomplete.getPlace();
      if (place && place.geometry && place.geometry.location) {
        const lat = place.geometry.location.lat();
        const lng = place.geometry.location.lng();
        // Center map and set marker
        if (map) {
          map.panTo({ lat, lng });
          map.setZoom(16);
        }
        setSelectedLocation({ lat, lng });
        setMarker({ lat, lng });
        setInfoWindow({ lat, lng });
        // Reverse geocode to get address
        reverseGeocode(lat, lng);
      }
    }
  };

  const reverseGeocode = async (lat, lng) => {
    try {
      setLoading(true);

      // Check if API key is valid
      if (!apiKey || !apiKey.startsWith('AIza')) {
        setError('Google Maps API key is not configured. Please add your API key to the environment variables.');
        setLoading(false);
        return;
      }

      const response = await fetch(
        `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${apiKey}`
      );
      const data = await response.json();

      if (data.results && data.results[0]) {
        const addressComponents = data.results[0].address_components;
        const formattedAddress = data.results[0].formatted_address;

        // Extract address components
        const street = addressComponents.find(comp =>
          comp.types.includes('route') || comp.types.includes('street_number')
        )?.long_name || '';

        const city = addressComponents.find(comp =>
          comp.types.includes('locality') || comp.types.includes('administrative_area_level_2')
        )?.long_name || '';

        const state = addressComponents.find(comp =>
          comp.types.includes('administrative_area_level_1')
        )?.long_name || '';

        const zipCode = addressComponents.find(comp =>
          comp.types.includes('postal_code')
        )?.long_name || '';

        const addressData = {
          coordinates: { lat, lng },
          fullAddress: formattedAddress,
          street,
          city,
          state,
          zipCode
        };

        setAddress(formattedAddress);
        onLocationSelect(addressData);
      }
    } catch (error) {
      console.error('Error reverse geocoding:', error);
      setError('Failed to get address details. Please check your internet connection.');
    } finally {
      setLoading(false);
    }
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
        const newLocation = { lat: latitude, lng: longitude };

        // Clear previous location data before setting new one
        setSelectedLocation(null);
        setMarker(null);
        setInfoWindow(null);
        setAddress('');

        // Set new location data
        setSelectedLocation(newLocation);
        setMarker(newLocation);
        setInfoWindow(newLocation);

        // Center map on current location
        if (map) {
          map.panTo(newLocation);
          map.setZoom(15);
        }

        // Get address for current location
        reverseGeocode(latitude, longitude);
      },
      (error) => {
        console.error('Error getting location:', error);
        setError('Unable to get your current location. Please allow location access or select manually.');
        setLoading(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 300000
      }
    );
  };

  const handleConfirmLocation = () => {
    if (selectedLocation && address) {
      const addressData = {
        coordinates: selectedLocation,
        fullAddress: address,
        // You can add more address parsing here if needed
      };
      onLocationSelect(addressData);
    }
  };

  // Show error if API key is not configured
  if (!apiKey || !apiKey.startsWith('AIza')) {
    return (
      <Box sx={{
        height: height,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: '#f5f5f5',
        borderRadius: '12px',
        p: 3
      }}>
        <Typography variant="h6" color="text.secondary" gutterBottom>
          Google Maps API Key Required
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', mb: 2 }}>
          Please configure your Google Maps API key to use the map functionality.
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'center', mb: 1 }}>
          <strong>For Production Deployment:</strong><br />
          Set environment variable: VITE_GOOGLE_MAPS_API_KEY=your_api_key
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'center', mb: 1 }}>
          <strong>For Local Development:</strong><br />
          Create a .env file and add: VITE_GOOGLE_MAPS_API_KEY=your_api_key
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'center', mt: 1 }}>
          Current API Key: {apiKey ? `${apiKey.substring(0, 10)}...` : 'NOT_SET'}
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'center', mt: 1, color: 'error.main' }}>
          {!import.meta.env.VITE_GOOGLE_MAPS_API_KEY ? 'Environment variable not set!' : 'API key format is invalid'}
        </Typography>
        <Button
          variant="outlined"
          size="small"
          onClick={() => window.location.reload()}
          sx={{ mt: 2 }}
        >
          Retry
        </Button>
      </Box>
    );
  }

  // Show loading state while script is loading
  if (scriptLoading && !isGoogleMapsLoaded) {
    return (
      <Box sx={{
        height: height,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: '#f5f5f5',
        borderRadius: '12px',
        p: 3
      }}>
        <CircularProgress size={40} sx={{ mb: 2 }} />
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          Loading Google Maps...
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'center' }}>
          This may take a few seconds. If it doesn't load, try refreshing the page.
        </Typography>
      </Box>
    );
  }

  // Show error if LoadScript failed
  if (loadScriptError) {
    return (
      <Box sx={{
        height: height,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: '#f5f5f5',
        borderRadius: '12px',
        p: 3
      }}>
        <Typography variant="h6" color="text.secondary" gutterBottom>
          Script Loading Error
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', mb: 2 }}>
          {loadScriptError}
        </Typography>
        <Button
          variant="outlined"
          size="small"
          onClick={() => window.location.reload()}
        >
          Retry
        </Button>
      </Box>
    );
  }

  // Show error if map failed to load
  if (mapLoadError) {
    return (
      <Box sx={{
        height: height,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: '#f5f5f5',
        borderRadius: '12px',
        p: 3
      }}>
        <Typography variant="h6" color="text.secondary" gutterBottom>
          Map Loading Error
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', mb: 2 }}>
          {mapLoadError}
        </Typography>
        <Box sx={{ textAlign: 'center' }}>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
            <strong>Common Solutions:</strong>
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
            1. Disable ad blockers for this site
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
            2. Check your internet connection
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
            3. Verify your API key is correct and has proper domain restrictions
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
            4. Check if billing is enabled for your Google Cloud project
          </Typography>
          <Button
            variant="outlined"
            size="small"
            onClick={() => window.location.reload()}
          >
            Retry
          </Button>
        </Box>
      </Box>
    );
  }

  return (
    <Box sx={{ position: 'relative' }}>
      {/* Address Search Bar */}
      <Box sx={{
        position: 'absolute',
        top: 16,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 1200,
        width: '90%',
        maxWidth: 400,
        bgcolor: 'white',
        borderRadius: 2,
        boxShadow: 3,
        p: 1,
        display: 'flex',
        alignItems: 'center',
      }}>
        <LoadScript
          googleMapsApiKey={apiKey}
          libraries={['places']}
        >
          <Autocomplete
            onLoad={setAutocomplete}
            onPlaceChanged={onPlaceChanged}
          >
            <input
              type="text"
              placeholder="Search for address..."
              style={{
                width: '100%',
                border: 'none',
                outline: 'none',
                fontSize: 16,
                padding: 8,
                borderRadius: 4,
                background: 'transparent',
              }}
            />
          </Autocomplete>
        </LoadScript>
      </Box>
      {/* Map */}
      <LoadScript
        googleMapsApiKey={apiKey}
        libraries={['places', 'marker']} // [NEW] Added marker library for AdvancedMarkerElement
        onLoad={onLoadScriptLoad}
        onError={onLoadScriptError}
      >
        <GoogleMap
          mapContainerStyle={mapContainerStyle}
          center={defaultCenter}
          zoom={12}
          onLoad={onMapLoad}
          onClick={onMapClick}
          options={{
            mapId: mapId, // [NEW] Added Map ID
            zoomControl: true,
            streetViewControl: false,
            mapTypeControl: false,
            fullscreenControl: false,
            styles: [
              {
                featureType: "poi",
                elementType: "labels",
                stylers: [{ visibility: "off" }]
              }
            ]
          }}
        >
          {/* Restaurant Marker */}
          {restaurantLocation && showRestaurantMarker && (
            <AdvancedMarker
              position={restaurantLocation}
              icon={{
                url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
                  <svg width="40" height="40" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <defs>
                      <filter id="restaurant-shadow" x="-50%" y="-50%" width="200%" height="200%">
                        <feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#000000" flood-opacity="0.3"/>
                      </filter>
                    </defs>
                    <!-- Restaurant building icon -->
                    <rect x="4" y="8" width="16" height="12" rx="1" fill="#d32f2f" filter="url(#restaurant-shadow)"/>
                    <!-- Restaurant sign/awning -->
                    <rect x="3" y="7" width="18" height="2" rx="1" fill="#b71c1c"/>
                    <!-- Windows -->
                    <rect x="6" y="10" width="3" height="3" fill="white" opacity="0.8"/>
                    <rect x="11" y="10" width="3" height="3" fill="white" opacity="0.8"/>
                    <rect x="16" y="10" width="3" height="3" fill="white" opacity="0.8"/>
                    <!-- Door -->
                    <rect x="10" y="13" width="4" height="7" fill="#8d6e63"/>
                    <!-- Restaurant symbol (fork and knife) -->
                    <path d="M8 4h2v2h-2z M14 4h2v2h-2z M9 3h1v1h-1z M14 3h1v1h-1z" fill="#d32f2f"/>
                    <path d="M8 6h2v1h-2z M14 6h2v1h-2z" fill="#d32f2f"/>
                  </svg>
                `)
              }}
              onClick={() => setInfoWindow(restaurantLocation)}
              title={restaurantName || "Restaurant Location"}
            />
          )}

          {/* User Selected Marker */}
          {marker && (!restaurantLocation || marker.lat !== restaurantLocation.lat || marker.lng !== restaurantLocation.lng) && (
            <AdvancedMarker
              position={marker}
              icon={{
                url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5 2.5 2.5z" fill="#1976d2"/>
                  </svg>
                `)
              }}
            />
          )}

          {/* Info Window */}
          {infoWindow && (
            <InfoWindow
              position={infoWindow}
              onCloseClick={() => setInfoWindow(null)}
            >
              <Box sx={{ p: 1, maxWidth: 200 }}>
                {infoWindow === restaurantLocation ? (
                  // Restaurant Info Window
                  <>
                    <Typography variant="body2" sx={{ fontWeight: 500, color: '#d32f2f' }}>
                      {restaurantName || 'Restaurant Location'}
                    </Typography>
                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                      🏪 Restaurant Location
                    </Typography>
                    <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mt: 0.5 }}>
                      Jalgaon, Maharashtra, India
                    </Typography>
                    <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                      📍 Delivery pickup point
                    </Typography>
                  </>
                ) : (
                  // User Selected Location Info Window
                  <>
                    <Typography variant="body2" sx={{ fontWeight: 500 }}>
                      Selected Location
                    </Typography>
                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                      {address || 'Loading address...'}
                    </Typography>
                  </>
                )}
              </Box>
            </InfoWindow>
          )}
        </GoogleMap>
      </LoadScript>


      {/* Location Buttons */}
      <Box sx={{ position: 'absolute', top: 16, right: 16, display: 'flex', flexDirection: 'column', gap: 1 }}>
        {/* Restaurant Location Button */}
        {restaurantLocation && (
          <Tooltip title="Center on restaurant location">
            <IconButton
              onClick={() => {
                if (map) {
                  map.panTo(restaurantLocation);
                  map.setZoom(15);
                  setInfoWindow(restaurantLocation);
                }
              }}
              sx={{
                bgcolor: 'white',
                boxShadow: 2,
                '&:hover': {
                  bgcolor: 'grey.100'
                }
              }}
            >
              <RestaurantIcon sx={{ color: '#d32f2f' }} />
            </IconButton>
          </Tooltip>
        )}

        {/* Current Location Button */}
        {showLocationButton && (
          <Tooltip title="Use my current location">
            <IconButton
              onClick={getCurrentLocation}
              disabled={loading}
              sx={{
                bgcolor: 'white',
                boxShadow: 2,
                '&:hover': {
                  bgcolor: 'grey.100'
                }
              }}
            >
              {loading ? (
                <CircularProgress size={20} />
              ) : (
                <MyLocationIcon />
              )}
            </IconButton>
          </Tooltip>
        )}
      </Box>

      {/* Error Alert */}
      {error && (
        <Alert
          severity="error"
          sx={{
            position: 'absolute',
            top: 16,
            left: 16,
            right: 80,
            zIndex: 1000
          }}
          onClose={() => setError(null)}
        >
          {error}
        </Alert>
      )}

      {/* Confirm Button */}
      {selectedLocation && address && allowLocationSelection && (
        <Button
          variant="contained"
          onClick={handleConfirmLocation}
          startIcon={<LocationOnIcon />}
          sx={{
            position: 'absolute',
            bottom: 16,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 1000,
            borderRadius: 2,
            px: 3
          }}
        >
          Confirm Location
        </Button>
      )}
    </Box>
  );
};

export default MapComponent; 