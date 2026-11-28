import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  TextField,
  Button,
  Grid,
  Alert,
  Divider,
  Chip,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  IconButton,
  Tooltip,
  Paper,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  CircularProgress,
  Switch,
  FormControlLabel
} from '@mui/material';
import {
  Settings as SettingsIcon,
  LocationOn as LocationIcon,
  Restaurant as RestaurantIcon,
  Save as SaveIcon,
  ExpandMore as ExpandMoreIcon,
  Edit as EditIcon,
  CheckCircle as CheckCircleIcon,
  Warning as WarningIcon,
  Info as InfoIcon,
  Map as MapIcon,
  Phone as PhoneIcon,
  Email as EmailIcon,
  AccessTime as TimeIcon,
  Refresh as RefreshIcon,
  History as HistoryIcon
} from '@mui/icons-material';

// Import the local map component
import RestaurantMapComponent from './RestaurantMapComponent';

// Import API utilities
import {
  restaurantSettingsApi,
  adminRestaurantSettingsApi,
  settingsUtils,
  errorHandler
} from '../utils/restaurantSettingsApi';

const RestaurantSettings = () => {
  const [restaurantData, setRestaurantData] = useState(settingsUtils.getDefaultSettings());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const [editing, setEditing] = useState({
    basic: false,
    location: false,
    contact: false,
    timing: false,
    hours: false
  });

  const [showMap, setShowMap] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // Load restaurant data from API on component mount
  useEffect(() => {
    loadRestaurantSettings();
    checkAuthentication();
  }, []);

  const checkAuthentication = () => {
    const authenticated = errorHandler.isAuthenticated();
    setIsAuthenticated(authenticated);
  };

  // Replace loadRestaurantSettings to always fetch /current and set isOpen from response
  const loadRestaurantSettings = async () => {
    try {
      setLoading(true);
      const response = await restaurantSettingsApi.getCurrentSettings();
      if (response.success) {
        const transformedData = settingsUtils.transformToFrontendFormat(response.data.data);
        setRestaurantData(transformedData);
      } else {
        // If no settings found, use defaults
        setRestaurantData(settingsUtils.getDefaultSettings());
      }
    } catch (error) {
      setRestaurantData(settingsUtils.getDefaultSettings());
      setErrorMessage(errorHandler.handleApiError(error));
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (section) => {
    if (!isAuthenticated) {
      setErrorMessage('Authentication required to save settings. Please log in as admin.');
      setTimeout(() => setErrorMessage(''), 5000);
      return;
    }

    try {
      setSaving(true);

      // Transform data to API format
      const apiData = settingsUtils.transformToApiFormat(restaurantData);

      // Save to backend API
      const response = await adminRestaurantSettingsApi.updateSettings(apiData);

      if (response.success) {
        // Update local state with response data
        const updatedData = settingsUtils.transformToFrontendFormat(response.data.data);
        setRestaurantData(updatedData);

        setSuccessMessage(`${section} settings updated successfully! Changes will be reflected in the customer app.`);
        setEditing(prev => ({ ...prev, [section]: false }));

        // Clear success message after 3 seconds
        setTimeout(() => setSuccessMessage(''), 3000);
      } else {
        setErrorMessage(response.message || 'Failed to save settings');
        setTimeout(() => setErrorMessage(''), 3000);
      }
    } catch (error) {
      console.error('Error saving settings:', error);
      setErrorMessage(errorHandler.handleApiError(error));
      setTimeout(() => setErrorMessage(''), 5000);
    } finally {
      setSaving(false);
    }
  };

  // After a successful toggle update, call loadRestaurantSettings() to sync UI
  const handleStatusUpdate = async (statusData) => {
    if (!isAuthenticated) {
      setErrorMessage('Authentication required to update status. Please log in as admin.');
      setTimeout(() => setErrorMessage(''), 5000);
      return;
    }
    const prevValue = restaurantData.isOpen;
    setRestaurantData(prev => ({ ...prev, isOpen: statusData.isOpen }));
    try {
      setSaving(true);
      const response = await adminRestaurantSettingsApi.updateStatus(statusData);
      if (response.success) {
        await loadRestaurantSettings(); // Always sync from backend after update
        setSuccessMessage('Restaurant status updated successfully!');
        setTimeout(() => setSuccessMessage(''), 3000);
      } else {
        setRestaurantData(prev => ({ ...prev, isOpen: prevValue }));
        setErrorMessage(response.message || 'Failed to update status');
        setTimeout(() => setErrorMessage(''), 3000);
      }
    } catch (error) {
      setRestaurantData(prev => ({ ...prev, isOpen: prevValue }));
      setErrorMessage(errorHandler.handleApiError(error));
      setTimeout(() => setErrorMessage(''), 5000);
    } finally {
      setSaving(false);
    }
  };

  const handleRefresh = () => {
    loadRestaurantSettings();
  };

  const handleLocationChange = ({ location, restaurantName }) => {
    setRestaurantData(prev => ({
      ...prev,
      location,
      name: restaurantName
    }));
  };




  const handleTimingChange = (field, value) => {
    setRestaurantData(prev => ({
      ...prev,
      timing: {
        ...prev.timing,
        [field]: value
      }
    }));
  };

  const handleAddressChange = (field, value) => {
    setRestaurantData(prev => ({
      ...prev,
      address: {
        ...prev.address,
        [field]: value
      }
    }));
  };

  const handleContactChange = (field, value) => {
    setRestaurantData(prev => ({
      ...prev,
      contact: {
        ...prev.contact,
        [field]: value
      }
    }));
  };

  const getFullAddress = () => {
    const { address } = restaurantData;
    return `${address.street}, ${address.city}, ${address.state} ${address.zipCode}, ${address.country}`;
  };

  const getStatusColor = () => {
    if (restaurantData.isMaintenance) return 'warning';
    if (restaurantData.isHoliday) return 'error';
    if (!restaurantData.isOutletWorking) return 'error';
    return restaurantData.isOpen ? 'success' : 'error';
  };

  const getStatusText = () => {
    if (restaurantData.isMaintenance) return 'Maintenance';
    if (restaurantData.isHoliday) return 'Holiday';
    if (!restaurantData.isOutletWorking) return 'Outlet Closed';
    return restaurantData.isOpen ? 'Open' : 'Closed';
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3, mt: 2 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" sx={{ fontWeight: 600 }}>
          <SettingsIcon sx={{ mr: 2, verticalAlign: 'middle' }} />
          Restaurant Settings
        </Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={handleRefresh}
            disabled={loading}
          >
            Refresh
          </Button>
          {!isAuthenticated && (
            <Alert severity="warning" sx={{ py: 0 }}>
              Admin login required to save changes
            </Alert>
          )}
        </Box>
      </Box>

      {/* Success/Error Messages */}
      {successMessage && (
        <Alert severity="success" sx={{ mb: 2 }}>
          {successMessage}
        </Alert>
      )}
      {errorMessage && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {errorMessage}
        </Alert>
      )}

      <Grid container spacing={3}>
        {/* Basic Information */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                  <RestaurantIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
                  Basic Information
                </Typography>
                <Box>
                  <Chip
                    label={getStatusText()}
                    color={getStatusColor()}
                    size="small"
                    sx={{ mr: 1 }}
                  />
                  <IconButton
                    onClick={() => setEditing(prev => ({ ...prev, basic: !prev.basic }))}
                    size="small"
                    disabled={!isAuthenticated}
                  >
                    <EditIcon />
                  </IconButton>
                </Box>
              </Box>

              {editing.basic ? (
                <Box>
                  <TextField
                    fullWidth
                    label="Restaurant Name"
                    value={restaurantData.name}
                    onChange={(e) => setRestaurantData(prev => ({ ...prev, name: e.target.value }))}
                    sx={{ mb: 2 }}
                  />
                  <TextField
                    fullWidth
                    label="Delivery Radius (km)"
                    type="number"
                    value={restaurantData.deliveryRadius}
                    onChange={(e) => setRestaurantData(prev => ({ ...prev, deliveryRadius: parseFloat(e.target.value) }))}
                    sx={{ mb: 2 }}
                  />
                  <Box sx={{ display: 'flex', gap: 1 }}>
                    <Button
                      variant="contained"
                      startIcon={saving ? <CircularProgress size={20} /> : <SaveIcon />}
                      onClick={() => handleSave('basic')}
                      disabled={saving}
                    >
                      {saving ? 'Saving...' : 'Save'}
                    </Button>
                    <Button
                      variant="outlined"
                      onClick={() => setEditing(prev => ({ ...prev, basic: false }))}
                      disabled={saving}
                    >
                      Cancel
                    </Button>
                  </Box>
                </Box>
              ) : (
                <Box>
                  <Typography variant="body1" sx={{ mb: 1 }}>
                    <strong>Name:</strong> {restaurantData.name}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    <strong>Delivery Radius:</strong> {restaurantData.deliveryRadius} km
                  </Typography>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Restaurant Status Management */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                <WarningIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
                Restaurant Status
              </Typography>

              <Box sx={{ mb: 2 }}>
                <FormControlLabel
                  control={
                    <Switch
                      checked={restaurantData.isOpen}
                      onChange={e => handleStatusUpdate({ isOpen: e.target.checked })}
                      disabled={!isAuthenticated || saving}
                    />
                  }
                  label="Restaurant Open"
                />
              </Box>

              <Alert severity="info" sx={{ mt: 2 }}>
                <InfoIcon sx={{ mr: 1 }} />
                Current Status: {getStatusText()}
                {restaurantData.status && (
                  <div>Message: {restaurantData.status.message}</div>
                )}
              </Alert>
            </CardContent>
          </Card>
        </Grid>

        {/* Operating Hours & Auto-Timing */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                  <TimeIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
                  Operating Hours
                </Typography>
                <IconButton
                  onClick={() => setEditing(prev => ({ ...prev, timing: !prev.timing }))}
                  size="small"
                  disabled={!isAuthenticated}
                >
                  <EditIcon />
                </IconButton>
              </Box>

              {editing.timing ? (
                <Box>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={restaurantData.timing?.isAuto || false}
                        onChange={(e) => handleTimingChange('isAuto', e.target.checked)}
                      />
                    }
                    label="Enable Automatic Timing"
                    sx={{ mb: 2, display: 'block' }}
                  />

                  {restaurantData.timing?.isAuto && (
                    <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
                      <TextField
                        fullWidth
                        label="Opening Time"
                        type="time"
                        value={restaurantData.timing?.openTime || '09:00'}
                        onChange={(e) => handleTimingChange('openTime', e.target.value)}
                        InputLabelProps={{ shrink: true }}
                      />
                      <TextField
                        fullWidth
                        label="Closing Time"
                        type="time"
                        value={restaurantData.timing?.closeTime || '22:00'}
                        onChange={(e) => handleTimingChange('closeTime', e.target.value)}
                        InputLabelProps={{ shrink: true }}
                      />
                    </Box>
                  )}

                  {!restaurantData.timing?.isAuto && (
                    <Alert severity="info" sx={{ mb: 2 }}>
                      Enable automatic timing to let the system open and close the restaurant for you.
                    </Alert>
                  )}

                  <Box sx={{ display: 'flex', gap: 1 }}>
                    <Button
                      variant="contained"
                      startIcon={saving ? <CircularProgress size={20} /> : <SaveIcon />}
                      onClick={() => handleSave('timing')}
                      disabled={saving}
                    >
                      {saving ? 'Saving...' : 'Save'}
                    </Button>
                    <Button
                      variant="outlined"
                      onClick={() => setEditing(prev => ({ ...prev, timing: false }))}
                      disabled={saving}
                    >
                      Cancel
                    </Button>
                  </Box>
                </Box>
              ) : (
                <Box>
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="body2" color="text.secondary">
                      Automatic Timing:
                    </Typography>
                    <Chip
                      label={restaurantData.timing?.isAuto ? "Enabled" : "Disabled"}
                      color={restaurantData.timing?.isAuto ? "success" : "default"}
                      size="small"
                      variant={restaurantData.timing?.isAuto ? "filled" : "outlined"}
                    />
                  </Box>

                  {restaurantData.timing?.isAuto && (
                    <Grid container spacing={2}>
                      <Grid item xs={6}>
                        <Typography variant="body2" color="text.secondary">Opening Time</Typography>
                        <Typography variant="h6">{restaurantData.timing?.openTime || '--:--'}</Typography>
                      </Grid>
                      <Grid item xs={6}>
                        <Typography variant="body2" color="text.secondary">Closing Time</Typography>
                        <Typography variant="h6">{restaurantData.timing?.closeTime || '--:--'}</Typography>
                      </Grid>
                    </Grid>
                  )}

                  {!restaurantData.timing?.isAuto && (
                    <Typography variant="body2" color="text.secondary">
                      Manual control is active. Turn on auto-timing to automate opening hours.
                    </Typography>
                  )}
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Contact Information */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                  <PhoneIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
                  Contact Information
                </Typography>
                <IconButton
                  onClick={() => setEditing(prev => ({ ...prev, contact: !prev.contact }))}
                  size="small"
                  disabled={!isAuthenticated}
                >
                  <EditIcon />
                </IconButton>
              </Box>

              {editing.contact ? (
                <Box>
                  <TextField
                    fullWidth
                    label="Phone"
                    value={restaurantData.contact.phone}
                    onChange={(e) => handleContactChange('phone', e.target.value)}
                    sx={{ mb: 2 }}
                  />
                  <TextField
                    fullWidth
                    label="Email"
                    type="email"
                    value={restaurantData.contact.email}
                    onChange={(e) => handleContactChange('email', e.target.value)}
                    sx={{ mb: 2 }}
                  />
                  <TextField
                    fullWidth
                    label="Website"
                    value={restaurantData.contact.website}
                    onChange={(e) => handleContactChange('website', e.target.value)}
                    sx={{ mb: 2 }}
                  />
                  <Box sx={{ display: 'flex', gap: 1 }}>
                    <Button
                      variant="contained"
                      startIcon={saving ? <CircularProgress size={20} /> : <SaveIcon />}
                      onClick={() => handleSave('contact')}
                      disabled={saving}
                    >
                      {saving ? 'Saving...' : 'Save'}
                    </Button>
                    <Button
                      variant="outlined"
                      onClick={() => setEditing(prev => ({ ...prev, contact: false }))}
                      disabled={saving}
                    >
                      Cancel
                    </Button>
                  </Box>
                </Box>
              ) : (
                <Box>
                  <Typography variant="body2" sx={{ mb: 1 }}>
                    <PhoneIcon sx={{ mr: 1, fontSize: 16, verticalAlign: 'middle' }} />
                    {restaurantData.contact.phone}
                  </Typography>
                  <Typography variant="body2" sx={{ mb: 1 }}>
                    <EmailIcon sx={{ mr: 1, fontSize: 16, verticalAlign: 'middle' }} />
                    {restaurantData.contact.email}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {restaurantData.contact.website}
                  </Typography>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Address Information */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                  <LocationIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
                  Address Information
                </Typography>
                <IconButton
                  onClick={() => setEditing(prev => ({ ...prev, location: !prev.location }))}
                  size="small"
                  disabled={!isAuthenticated}
                >
                  <EditIcon />
                </IconButton>
              </Box>

              {editing.location ? (
                <Box>
                  <TextField
                    fullWidth
                    label="Street Address"
                    value={restaurantData.address.street}
                    onChange={(e) => handleAddressChange('street', e.target.value)}
                    sx={{ mb: 2 }}
                  />
                  <Grid container spacing={2}>
                    <Grid item xs={6}>
                      <TextField
                        fullWidth
                        label="City"
                        value={restaurantData.address.city}
                        onChange={(e) => handleAddressChange('city', e.target.value)}
                      />
                    </Grid>
                    <Grid item xs={6}>
                      <TextField
                        fullWidth
                        label="State"
                        value={restaurantData.address.state}
                        onChange={(e) => handleAddressChange('state', e.target.value)}
                      />
                    </Grid>
                  </Grid>
                  <Grid container spacing={2} sx={{ mt: 1 }}>
                    <Grid item xs={6}>
                      <TextField
                        fullWidth
                        label="ZIP Code"
                        value={restaurantData.address.zipCode}
                        onChange={(e) => handleAddressChange('zipCode', e.target.value)}
                      />
                    </Grid>
                    <Grid item xs={6}>
                      <TextField
                        fullWidth
                        label="Country"
                        value={restaurantData.address.country}
                        onChange={(e) => handleAddressChange('country', e.target.value)}
                      />
                    </Grid>
                  </Grid>
                  <Box sx={{ display: 'flex', gap: 1, mt: 2 }}>
                    <Button
                      variant="contained"
                      startIcon={saving ? <CircularProgress size={20} /> : <SaveIcon />}
                      onClick={() => handleSave('location')}
                      disabled={saving}
                    >
                      {saving ? 'Saving...' : 'Save'}
                    </Button>
                    <Button
                      variant="outlined"
                      onClick={() => setEditing(prev => ({ ...prev, location: false }))}
                      disabled={saving}
                    >
                      Cancel
                    </Button>
                  </Box>
                </Box>
              ) : (
                <Box>
                  <Typography variant="body2" sx={{ mb: 1 }}>
                    {getFullAddress()}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    <strong>Coordinates:</strong> {restaurantData.location.lat.toFixed(6)}, {restaurantData.location.lng.toFixed(6)}
                  </Typography>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Location Management */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                  <MapIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
                  Location Management
                </Typography>
                <Button
                  variant="outlined"
                  startIcon={<MapIcon />}
                  onClick={() => setShowMap(!showMap)}
                >
                  {showMap ? 'Hide Map' : 'Show Map'}
                </Button>
              </Box>

              <Alert severity="info" sx={{ mb: 2 }}>
                <InfoIcon sx={{ mr: 1 }} />
                Use the map below to set your restaurant's exact location. This location will be used for delivery calculations and customer navigation.
              </Alert>

              {showMap && (
                <Box sx={{ mb: 2 }}>
                  <RestaurantMapComponent
                    restaurantLocation={restaurantData.location}
                    restaurantName={restaurantData.name}
                    onLocationChange={handleLocationChange}
                    height="400px"
                  />
                </Box>
              )}

              <Paper sx={{ p: 2, bgcolor: '#f5f5f5' }}>
                <Typography variant="subtitle2" gutterBottom>
                  Current Location Details:
                </Typography>
                <Grid container spacing={2}>
                  <Grid item xs={12} md={6}>
                    <Typography variant="body2">
                      <strong>Latitude:</strong> {restaurantData.location.lat.toFixed(6)}
                    </Typography>
                    <Typography variant="body2">
                      <strong>Longitude:</strong> {restaurantData.location.lng.toFixed(6)}
                    </Typography>
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <Typography variant="body2">
                      <strong>Full Address:</strong>
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {getFullAddress()}
                    </Typography>
                  </Grid>
                </Grid>
              </Paper>
            </CardContent>
          </Card>
        </Grid>

        {/* Settings Summary */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                Settings Summary
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={12} md={3}>
                  <Paper sx={{ p: 2, textAlign: 'center', bgcolor: 'primary.light', color: 'white' }}>
                    <RestaurantIcon sx={{ fontSize: 40, mb: 1 }} />
                    <Typography variant="h6">{restaurantData.name}</Typography>
                    <Chip
                      label={getStatusText()}
                      color={getStatusColor()}
                      size="small"
                      sx={{ mt: 1 }}
                    />
                  </Paper>
                </Grid>
                <Grid item xs={12} md={3}>
                  <Paper sx={{ p: 2, textAlign: 'center', bgcolor: 'secondary.light', color: 'white' }}>
                    <LocationIcon sx={{ fontSize: 40, mb: 1 }} />
                    <Typography variant="h6">Location</Typography>
                    <Typography variant="body2">{restaurantData.address.city}</Typography>
                  </Paper>
                </Grid>
                <Grid item xs={12} md={3}>
                  <Paper sx={{ p: 2, textAlign: 'center', bgcolor: 'success.light', color: 'white' }}>
                    <TimeIcon sx={{ fontSize: 40, mb: 1 }} />
                    <Typography variant="h6">Hours</Typography>
                    <Typography variant="body2">Daily Operations</Typography>
                  </Paper>
                </Grid>
                <Grid item xs={12} md={3}>
                  <Paper sx={{ p: 2, textAlign: 'center', bgcolor: 'warning.light', color: 'white' }}>
                    <PhoneIcon sx={{ fontSize: 40, mb: 1 }} />
                    <Typography variant="h6">Contact</Typography>
                    <Typography variant="body2">{restaurantData.contact.phone}</Typography>
                  </Paper>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default RestaurantSettings; 