import React, { useState, useEffect, useRef } from 'react';
import {
  Box,
  Button,
  Typography,
  CircularProgress,
  Alert,
  IconButton,
  Tooltip,
  Snackbar
} from '@mui/material';
import MyLocationIcon from '@mui/icons-material/MyLocation';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import RestaurantIcon from '@mui/icons-material/Restaurant';
import { GOOGLE_MAPS_API_KEY, GOOGLE_MAPS_MAP_ID } from '../config';
import MapFallback from './MapFallback';
import { loadGoogleMaps, isGoogleMapsLoaded } from '../utils/googleMapsLoader';

const AlternativeMapComponent = ({
  onLocationSelect,
  initialLocation = { lat: 21.0071508, lng: 75.5636067 },
  height = "400px",
  showLocationButton = true,
  allowLocationSelection = true,
  restaurantLocation = null,
  restaurantName = "",
  showRestaurantMarker = true,
  deliveryRadius = 0 // Radius in km
}) => {
  const [map, setMap] = useState(null);
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [address, setAddress] = useState('');
  const [mapLoaded, setMapLoaded] = useState(false);
  const [scriptLoading, setScriptLoading] = useState(true);
  const [isBlocked, setIsBlocked] = useState(false);
  const [customerLocation, setCustomerLocation] = useState(null);
  const deliveryMarkerRef = useRef(null);
  const [deliveryInfoWindow, setDeliveryInfoWindow] = useState(null);
  const mapRef = useRef(null);
  const scriptRef = useRef(null);
  // Add a ref to store all user-created markers
  const userMarkersRef = useRef([]);
  const radiusCircleRef = useRef(null);
  const searchInputRef = useRef(null);

  const apiKey = GOOGLE_MAPS_API_KEY;
  const mapId = GOOGLE_MAPS_MAP_ID;

  const [snackbar, setSnackbar] = useState({
    open: false,
    message: ''
  });

  const handleCloseSnackbar = () => {
    setSnackbar({ ...snackbar, open: false });
  };

  // Function to clear all markers
  const clearAllMarkers = () => {
    userMarkersRef.current.forEach(marker => marker.setMap(null));
    userMarkersRef.current = [];
    if (deliveryInfoWindow) {
      deliveryInfoWindow.close();
      setDeliveryInfoWindow(null);
    }
    // Only one delivery marker (customer selection) is allowed at a time
  };

  // Function to clear only delivery markers
  const clearDeliveryMarkers = () => {
    if (deliveryMarkerRef.current) {
      deliveryMarkerRef.current.setMap(null);
      deliveryMarkerRef.current = null;
    }
    if (deliveryInfoWindow) {
      deliveryInfoWindow.close();
      setDeliveryInfoWindow(null);
    }
  };

  useEffect(() => {
    console.log('🔍 AlternativeMapComponent Debug:');
    console.log('API Key:', apiKey ? 'SET' : 'NOT_SET');

    if (!apiKey || !apiKey.startsWith('AIza')) {
      setError('Google Maps API key is not configured. Please check your configuration.');
      setScriptLoading(false);
      return;
    }

    // Cleanup function
    return () => {
      if (scriptRef.current) {
        document.head.removeChild(scriptRef.current);
      }
    };
  }, [apiKey]);

  useEffect(() => {
    if (!apiKey || !apiKey.startsWith('AIza') || mapLoaded) return;

    // Use global Google Maps loader
    const loadMap = async () => {
      try {
        console.log('🔄 Loading Google Maps...');
        setScriptLoading(true);

        // Use the global loader
        await loadGoogleMaps(apiKey);

        console.log('✅ Google Maps loaded successfully');
        setScriptLoading(false);

        // Wait for DOM to be ready and initialize map
        const waitForContainer = (attempts = 0) => {
          if (mapRef.current) {
            console.log('✅ Map container found, initializing...');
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
        setIsBlocked(true);
      }
    };

    loadMap();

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
        console.log('🔄 Initializing map...');

        const mapInstance = new window.google.maps.Map(mapRef.current, {
          center: restaurantLocation || initialLocation,
          zoom: 12,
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
          // mapId removed to support standard markers and avoid configuration issues
        });

        setMap(mapInstance);
        setMapLoaded(true);
        console.log('✅ Map initialized successfully');

        // Initialize Autocomplete
        if (allowLocationSelection && searchInputRef.current) {
          const autocomplete = new window.google.maps.places.Autocomplete(searchInputRef.current, {
            fields: ["geometry", "formatted_address", "address_components"],
          });

          // Bias the autocomplete object to the user's geographical location,
          // as supplied by the browser's 'navigator.geolocation' object.
          if (mapInstance) {
            autocomplete.bindTo("bounds", mapInstance);
          }

          autocomplete.addListener("place_changed", () => {
            const place = autocomplete.getPlace();

            if (!place.geometry || !place.geometry.location) {
              // User entered the name of a Place that was not suggested and
              // pressed the Enter key, or the Place Details request failed.
              window.alert("No details available for input: '" + place.name + "'");
              return;
            }

            // If the place has a geometry, then present it on a map.
            if (place.geometry.viewport) {
              mapInstance.fitBounds(place.geometry.viewport);
            } else {
              mapInstance.setCenter(place.geometry.location);
              mapInstance.setZoom(17);
            }

            const lat = place.geometry.location.lat();
            const lng = place.geometry.location.lng();

            if (!isLocationValid({ lat, lng })) {
              setSnackbar({
                open: true,
                message: `We currently accept orders within ${deliveryRadius}km. We will expand it in the future!`
              });
              // Clear markers if invalid
              clearAllMarkers();
              setSelectedLocation(null);
              setAddress('');
              return;
            }

            setSelectedLocation({ lat, lng });

            // Clear all markers and add new one
            clearAllMarkers();

            // Add delivery marker
            const deliveryIconUrl = 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <defs>
                      <filter id="delivery-shadow" x="-50%" y="-50%" width="200%" height="200%">
                        <feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#000000" flood-opacity="0.3"/>
                      </filter>
                    </defs>
                    <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" fill="#1976d2" filter="url(#delivery-shadow)"/>
                    <circle cx="12" cy="9" r="2.5" fill="white"/>
                  </svg>
                `);

            const newDeliveryMarker = new window.google.maps.Marker({
              position: { lat, lng },
              map: mapInstance,
              title: 'Delivery Location',
              icon: {
                url: deliveryIconUrl,
                scaledSize: new window.google.maps.Size(32, 32),
                anchor: new window.google.maps.Point(16, 32)
              },
              clickable: true,
            });

            userMarkersRef.current.push(newDeliveryMarker);

            // Set address directly from place result if available to save API call
            if (place.formatted_address) {
              setAddress(place.formatted_address);

              // Parse address components similar to reverseGeocode
              const addressComponents = place.address_components;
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
                fullAddress: place.formatted_address,
                street,
                city,
                state,
                zipCode
              };
              onLocationSelect(addressData);
            } else {
              reverseGeocode(lat, lng);
            }
          });
        }

        // Add click listener for delivery location
        if (allowLocationSelection) {
          mapInstance.addListener('click', (event) => {
            const lat = event.latLng.lat();
            const lng = event.latLng.lng();

            if (!isLocationValid({ lat, lng })) {
              setSnackbar({
                open: true,
                message: `We currently accept orders within ${deliveryRadius}km. We will expand it in the future!`
              });
              return;
            }

            setSelectedLocation({ lat, lng });

            // Clear all existing markers first (only one marker allowed)
            clearAllMarkers();

            // Create new delivery marker
            // Create new delivery marker with standard Marker
            const deliveryIconUrl = 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <defs>
                      <filter id="delivery-shadow" x="-50%" y="-50%" width="200%" height="200%">
                        <feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#000000" flood-opacity="0.3"/>
                      </filter>
                    </defs>
                    <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" fill="#1976d2" filter="url(#delivery-shadow)"/>
                    <circle cx="12" cy="9" r="2.5" fill="white"/>
                  </svg>
                `);

            const newDeliveryMarker = new window.google.maps.Marker({
              position: { lat, lng },
              map: mapInstance,
              title: 'Delivery Location',
              icon: {
                url: deliveryIconUrl,
                scaledSize: new window.google.maps.Size(32, 32),
                anchor: new window.google.maps.Point(16, 32)
              },
              clickable: true,
            });

            userMarkersRef.current.push(newDeliveryMarker);

            // Create info window for delivery location
            const newDeliveryInfoWindow = new window.google.maps.InfoWindow({
              content: `
                <div style="padding: 8px; max-width: 200px;">
                  <div style="font-weight: 600; color: #1976d2; margin-bottom: 4px;">
                    Delivery Location
                  </div>
                  <div style="font-size: 12px; color: #666;">
                    📍 Click to set delivery address
                  </div>
                </div>
              `
            });

            setDeliveryInfoWindow(newDeliveryInfoWindow);

            // Show info window
            newDeliveryInfoWindow.open(mapInstance, newDeliveryMarker);

            // Get address for the selected location
            reverseGeocode(lat, lng);
          });
        }

        // Add restaurant marker
        if (restaurantLocation && showRestaurantMarker) {
          const restaurantIconUrl = 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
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
              `);

          const restaurantMarker = new window.google.maps.Marker({
            position: restaurantLocation,
            map: mapInstance,
            title: restaurantName || 'Restaurant Location',
            icon: {
              url: restaurantIconUrl,
              scaledSize: new window.google.maps.Size(40, 40),
              anchor: new window.google.maps.Point(20, 40)
            },
            clickable: true
          });

          // Add info window for restaurant
          const restaurantInfoWindow = new window.google.maps.InfoWindow({
            content: `
              <div style="padding: 8px; max-width: 200px;">
                <div style="font-weight: 600; color: #d32f2f; margin-bottom: 4px;">
                  ${restaurantName || 'Restaurant Location'}
                </div>
                <div style="font-size: 12px; color: #666;">
                  🏪 Restaurant Location
                </div>
                <div style="font-size: 12px; color: #666;">
                  Jalgaon, Maharashtra, India
                </div>
                <div style="font-size: 12px; color: #666;">
                  📍 Delivery pickup point
                </div>
              </div>
            `
          });

          restaurantMarker.addListener('click', () => {
            restaurantInfoWindow.open(mapInstance, restaurantMarker);
          });
        }

        // Add Delivery Radius Circle
        if (restaurantLocation && deliveryRadius > 0) {
          if (radiusCircleRef.current) {
            radiusCircleRef.current.setMap(null);
          }

          const circle = new window.google.maps.Circle({
            strokeColor: "#FF0000",
            strokeOpacity: 0.8,
            strokeWeight: 2,
            fillColor: "#FF0000",
            fillOpacity: 0.15,
            map: mapInstance,
            center: restaurantLocation,
            radius: deliveryRadius * 1000, // Convert km to meters
            clickable: false // Allow clicks to pass through to the map
          });

          radiusCircleRef.current = circle;
        }

      } catch (error) {
        console.error('❌ Error initializing map:', error);
        setError('Failed to initialize map. Please try refreshing the page.');
        setScriptLoading(false);
      }
    };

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
  }, [apiKey, restaurantLocation, initialLocation, allowLocationSelection, showRestaurantMarker, restaurantName, mapLoaded, scriptLoading, deliveryRadius]);

  // Fix for map rendering issues in Modals/Dialogs
  useEffect(() => {
    if (map) {
      // Trigger a resize event after a short delay to ensure the container dimensions are stable
      // This is common when maps are rendered inside animations or modals
      const timer = setTimeout(() => {
        if (window.google && window.google.maps) {
          window.google.maps.event.trigger(map, 'resize');
          map.setCenter(restaurantLocation || initialLocation);
          console.log('🔄 Map resized and centered');
        }
      }, 500);

      return () => clearTimeout(timer);
    }
  }, [map, restaurantLocation, initialLocation]);

  // Cleanup markers on unmount or when map changes
  useEffect(() => {
    return () => {
      clearAllMarkers();
    };
  }, [map]);

  // Additional cleanup when component unmounts
  useEffect(() => {
    return () => {
      clearAllMarkers();
    };
  }, []);

  const reverseGeocode = async (lat, lng) => {
    try {
      setLoading(true);

      if (!apiKey || !apiKey.startsWith('AIza')) {
        setError('Google Maps API key is not configured.');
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

        if (!isLocationValid({ lat, lng })) {
          setSnackbar({
            open: true,
            message: `We currently accept orders within ${deliveryRadius}km. We will expand it in the future!`
          });
          setAddress(formattedAddress); // Still show address
          // But don't select it for the parent
          return;
        }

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

    // Ensure only one marker is present
    clearAllMarkers();

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        const newLocation = { lat: latitude, lng: longitude };

        setCustomerLocation(newLocation);
        setSelectedLocation(newLocation);

        if (map) {
          map.panTo(newLocation);
          map.setZoom(15);

          // Add customer location marker
          // Add customer location marker
          // Add customer location marker
          const customerIconUrl = 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <defs>
                    <filter id="customer-shadow" x="-50%" y="-50%" width="200%" height="200%">
                      <feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#000000" flood-opacity="0.3"/>
                    </filter>
                  </defs>
                  <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" fill="#4caf50" filter="url(#customer-shadow)"/>
                  <circle cx="12" cy="9" r="2.5" fill="white"/>
                </svg>
              `);

          const newCustomerMarker = new window.google.maps.Marker({
            position: newLocation,
            map: map,
            title: 'Your Current Location',
            icon: {
              url: customerIconUrl,
              scaledSize: new window.google.maps.Size(28, 28),
              anchor: new window.google.maps.Point(14, 28)
            },
            clickable: true
          });

          userMarkersRef.current.push(newCustomerMarker);

          // Add info window for customer location
          const newCustomerInfoWindow = new window.google.maps.InfoWindow({
            content: `
              <div style="padding: 8px; max-width: 200px;">
                <div style="font-weight: 600; color: #4caf50; margin-bottom: 4px;">
                  Your Current Location
                </div>
                <div style="font-size: 12px; color: #666;">
                  📍 You are here
                </div>
              </div>
            `
          });

          newCustomerMarker.addListener('click', () => {
            newCustomerInfoWindow.open(map, newCustomerMarker);
          });
        }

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

  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371; // Radius of the earth in km
    const dLat = deg2rad(lat2 - lat1);
    const dLon = deg2rad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const d = R * c; // Distance in km
    return d;
  };

  const deg2rad = (deg) => {
    return deg * (Math.PI / 180);
  };

  const isLocationValid = (location) => {
    if (!deliveryRadius || !restaurantLocation || !location) return true;
    const distance = calculateDistance(
      location.lat,
      location.lng,
      restaurantLocation.lat,
      restaurantLocation.lng
    );
    return distance <= deliveryRadius;
  };

  const handleConfirmLocation = () => {
    if (selectedLocation && address) {
      if (!isLocationValid(selectedLocation)) {
        setSnackbar({
          open: true,
          message: `We currently accept orders within ${deliveryRadius}km. We will expand it in the future!`
        });
        return;
      }

      const addressData = {
        coordinates: selectedLocation,
        fullAddress: address,
      };
      onLocationSelect(addressData);
    }
  };

  const handleRetry = () => {
    setError(null);
    setMapLoaded(false);
    setScriptLoading(true);
    setMap(null);

    // Remove existing script
    if (scriptRef.current) {
      document.head.removeChild(scriptRef.current);
      scriptRef.current = null;
    }

    // Clear global callback
    if (window.initMap) {
      delete window.initMap;
    }

    // Force re-render
    setTimeout(() => {
      window.location.reload();
    }, 100);
  };

  // Render error state if fatal error (e.g. API key missing)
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

  // Show fallback if Google Maps is blocked by ad blocker
  if (isBlocked) {
    return (
      <MapFallback
        restaurantLocation={restaurantLocation}
        restaurantName={restaurantName}
        onLocationSelect={onLocationSelect}
        height={height}
      />
    );
  }

  // Show fatal error
  if (error && !map && !mapLoaded) {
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
          onClick={handleRetry}
        >
          Retry
        </Button>
      </Box>
    );
  }

  return (
    <Box sx={{ position: 'relative', height: height }}>
      {/* Search Input - Only show when map is fully loaded */}
      {allowLocationSelection && mapLoaded && (
        <Box
          sx={{
            position: 'absolute',
            top: 10,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 10,
            width: '80%',
            maxWidth: 400
          }}
        >
          <input
            ref={searchInputRef}
            type="text"
            placeholder="Search address..."
            style={{
              width: '100%',
              padding: '10px 15px',
              borderRadius: '25px',
              border: '1px solid #ddd',
              outline: 'none',
              boxShadow: '0 2px 6px rgba(0,0,0,0.2)',
              fontSize: '14px'
            }}
          />
        </Box>
      )}

      {/* Map Container - Always rendered to maintain DOM reference */}
      <div
        ref={mapRef}
        style={{
          width: '100%',
          height: '100%', // Use 100% of parent Box
          borderRadius: '12px',
          overflow: 'hidden',
          backgroundColor: '#e6e6e6' // Light grey placeholder
        }}
      />

      {/* Loading Overlay */}
      {(!mapLoaded || loading) && (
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
          bgcolor: 'rgba(245, 245, 245, 0.8)',
          borderRadius: '12px',
          zIndex: 5 // Above map, below controls
        }}>
          <CircularProgress size={40} sx={{ mb: 2 }} />
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            {loading ? 'Updating location...' : 'Loading map...'}
          </Typography>
        </Box>
      )}

      {/* Location Buttons - Only show when map is loaded */}
      {mapLoaded && (
        <Box sx={{ position: 'absolute', top: 60, right: 16, display: 'flex', flexDirection: 'column', gap: 1, zIndex: 10 }}>
          {/* Restaurant Location Button */}
          {restaurantLocation && (
            <Tooltip title="Center on restaurant location">
              <IconButton
                onClick={() => {
                  if (map) {
                    map.panTo(restaurantLocation);
                    map.setZoom(15);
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
          {showLocationButton && allowLocationSelection && (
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
                {loading ? <CircularProgress size={24} /> : <MyLocationIcon color="primary" />}
              </IconButton>
            </Tooltip>
          )}
        </Box>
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
            zIndex: 10,
            borderRadius: '28px',
            px: 3,
            boxShadow: '0 4px 12px rgba(0,0,0,0.2)'
          }}
        >
          Confirm Location
        </Button>
      )}


      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert onClose={handleCloseSnackbar} severity="warning" sx={{ width: '100%', borderRadius: 2 }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default AlternativeMapComponent;
