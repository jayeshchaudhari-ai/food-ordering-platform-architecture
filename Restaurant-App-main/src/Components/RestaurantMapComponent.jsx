import React, { useState, useEffect, useRef } from 'react';
import {
  Box,
  Button,
  Typography,
  CircularProgress,
  Alert,
  IconButton,
  Tooltip
} from '@mui/material';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import RestaurantIcon from '@mui/icons-material/Restaurant';
import { loadGoogleMaps, isGoogleMapsLoaded } from '../utils/googleMapsLoader';

const RestaurantMapComponent = ({
  restaurantLocation,
  restaurantName = "Restaurant",
  onLocationChange,
  height = "400px"
}) => {
  const [map, setMap] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [scriptLoading, setScriptLoading] = useState(true);
  const mapRef = useRef(null);

  // Use the same API key as customer app
  const apiKey = 'AIzaSyAoEwoe2tDPBdWj2jPjvPEImOU0fGBo180';

  useEffect(() => {
    if (!apiKey || !apiKey.startsWith('AIza') || mapLoaded) return;

    // Use global Google Maps loader
    const loadMap = async () => {
      try {
        // console.log('🔄 Loading Google Maps...');
        setScriptLoading(true);

        // Use the global loader
        await loadGoogleMaps(apiKey);

        // console.log('✅ Google Maps loaded successfully');
        setScriptLoading(false);

        // Wait for DOM to be ready and initialize map
        const waitForContainer = (attempts = 0) => {
          if (mapRef.current) {
            // console.log('✅ Map container found, initializing...');
            initializeMap();
          } else if (attempts < 50) { // Max 5 seconds (50 * 100ms)
            console.log(`⏳ Waiting for map container... (attempt ${attempts + 1})`);
            setTimeout(() => waitForContainer(attempts + 1), 100);
          } else {
            console.error('❌ Map container not found after timeout');
            setError('Map container not found. Please refresh the page.');
            setScriptLoading(false);
          }
        };

        waitForContainer();

      } catch (error) {
        console.error('❌ Failed to load Google Maps:', error);
        setError('Failed to load Google Maps. This might be due to an ad blocker. Please disable ad blockers for this site and try again.');
        setScriptLoading(false);
      }
    };

    loadMap();

    // Timeout to prevent infinite loading
    const timeout = setTimeout(() => {
      if (scriptLoading && !mapLoaded) {
        console.log('⚠️ Map loading timeout - forcing error state');
        setError('Map loading timed out. Please check your internet connection and try again.');
        setScriptLoading(false);
      }
    }, 15000); // 15 second timeout

    return () => {
      clearTimeout(timeout);
    };
  }, [apiKey, restaurantLocation, mapLoaded, scriptLoading]);

  const initializeMap = () => {
    if (!mapRef.current) {
      console.error('❌ Map container not found');
      setError('Map container not found. Please refresh the page.');
      setScriptLoading(false);
      return;
    }

    if (!isGoogleMapsLoaded()) {
      console.error('❌ Google Maps not available');
      setError('Google Maps not available. Please refresh the page.');
      setScriptLoading(false);
      return;
    }

    try {
      // console.log('🔄 Initializing map...');

      const mapInstance = new window.google.maps.Map(mapRef.current, {
        center: restaurantLocation,
        zoom: 15,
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
      });

      setMap(mapInstance);
      setMapLoaded(true);
      // console.log('✅ Map initialized successfully');

      // Add click listener for location selection
      mapInstance.addListener('click', (event) => {
        const lat = event.latLng.lat();
        const lng = event.latLng.lng();

        const newLocation = { lat, lng };

        // Update restaurant location
        if (onLocationChange) {
          onLocationChange({
            location: newLocation,
            restaurantName: restaurantName
          });
        }

        // Center map on new location
        mapInstance.panTo(newLocation);

        // Update restaurant marker
        updateRestaurantMarker(newLocation);
      });

      // Add initial restaurant marker
      updateRestaurantMarker(restaurantLocation);

    } catch (error) {
      console.error('❌ Error initializing map:', error);
      setError('Failed to initialize map. Please try refreshing the page.');
      setScriptLoading(false);
    }
  };

  const updateRestaurantMarker = (location) => {
    // Remove existing markers
    if (window.restaurantMarker) {
      window.restaurantMarker.setMap(null);
    }

    // Create new restaurant marker
    window.restaurantMarker = new window.google.maps.Marker({
      position: location,
      map: map,
      title: restaurantName,
      icon: {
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
      }
    });

    // Add info window for restaurant
    const restaurantInfoWindow = new window.google.maps.InfoWindow({
      content: `
        <div style="padding: 8px; max-width: 200px;">
          <div style="font-weight: 600; color: #d32f2f; margin-bottom: 4px;">
            ${restaurantName}
          </div>
          <div style="font-size: 12px; color: #666;">
            🏪 Restaurant Location
          </div>
          <div style="font-size: 12px; color: #666;">
            📍 Click map to change location
          </div>
        </div>
      `
    });

    window.restaurantMarker.addListener('click', () => {
      restaurantInfoWindow.open(map, window.restaurantMarker);
    });
  };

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
        <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center' }}>
          Please configure your Google Maps API key.
        </Typography>
      </Box>
    );
  }

  if (error) {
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
          Map Error
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', mb: 2 }}>
          {error}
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

  if (!mapLoaded) {
    return (
      <Box sx={{ position: 'relative' }}>
        {/* Always render the map container so ref is available */}
        <div
          ref={mapRef}
          style={{
            width: '100%',
            height: height,
            borderRadius: '12px',
            overflow: 'hidden',
            backgroundColor: '#f5f5f5'
          }}
        />

        {/* Loading overlay */}
        <Box sx={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          bgcolor: 'rgba(245, 245, 245, 0.9)',
          borderRadius: '12px',
          zIndex: 1
        }}>
          <CircularProgress size={40} sx={{ mb: 2 }} />
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            Loading map...
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'center' }}>
            This may take a few seconds. Please wait.
          </Typography>
        </Box>
      </Box>
    );
  }

  return (
    <Box sx={{ position: 'relative' }}>
      <div
        ref={mapRef}
        style={{
          width: '100%',
          height: height,
          borderRadius: '12px',
          overflow: 'hidden'
        }}
      />

      {/* Instructions */}
      <Box sx={{
        position: 'absolute',
        top: 16,
        left: 16,
        bgcolor: 'rgba(255, 255, 255, 0.9)',
        p: 1,
        borderRadius: 1,
        zIndex: 1000
      }}>
        <Typography variant="caption" color="text.secondary">
          💡 Click anywhere on the map to set restaurant location
        </Typography>
      </Box>

      {/* Restaurant Location Button */}
      <Tooltip title="Center on restaurant location">
        <IconButton
          onClick={() => {
            if (map) {
              map.panTo(restaurantLocation);
              map.setZoom(15);
            }
          }}
          sx={{
            position: 'absolute',
            top: 16,
            right: 16,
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
    </Box>
  );
};

export default RestaurantMapComponent; 