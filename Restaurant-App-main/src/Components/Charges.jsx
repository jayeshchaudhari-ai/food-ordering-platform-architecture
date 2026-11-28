import React, { useState, useEffect } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  Typography,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Switch,
  FormControlLabel,
  Divider,
  Grid,
  Paper,
  Snackbar,
  Alert,
  CircularProgress,
  Chip,
  IconButton,
  Tooltip,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  InputAdornment
} from '@mui/material';
import {
  LocalShipping as DeliveryIcon,
  Inventory as PackageIcon,
  Settings as SettingsIcon,
  Save as SaveIcon,
  Refresh as RefreshIcon,
  ExpandMore as ExpandMoreIcon,
  Info as InfoIcon,
  Calculate as CalculateIcon
} from '@mui/icons-material';
import api from '../utils/axiosConfig';

const Charges = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [charges, setCharges] = useState({
    packaging: {
      enabled: true,
      type: 'fixed', // 'fixed', 'percentage', 'per_item'
      value: 0,
      description: 'Packaging charges for food items'
    },
    delivery: {
      enabled: true,
      baseKm: 5,
      baseCharge: 0,
      perKmCharge: 0,
      freeDelivery: {
        enabled: false,
        minimumOrder: 0
      },
      description: 'Delivery charges based on distance'
    },
    gst: {
      enabled: true,
      percentage: 5, // Default 5% GST
      description: 'Goods and Services Tax'
    }
  });
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success'
  });

  useEffect(() => {
    fetchCharges();
  }, []);

  const fetchCharges = async () => {
    try {
      setLoading(true);
      const response = await api.get('/charges');
      if (response.data) {
        setCharges(response.data);
      }
    } catch (error) {
      console.error('Error fetching charges:', error);
      // If no charges exist, use default values
      setSnackbar({
        open: true,
        message: 'Using default charge settings',
        severity: 'info'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      await api.post('/charges', charges);
      setSnackbar({
        open: true,
        message: 'Charges updated successfully',
        severity: 'success'
      });
    } catch (error) {
      console.error('Error saving charges:', error);
      setSnackbar({
        open: true,
        message: error.response?.data?.message || 'Error saving charges',
        severity: 'error'
      });
    } finally {
      setSaving(false);
    }
  };

  const handleChargesChange = (section, field, value) => {
    setCharges(prev => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: value
      }
    }));
  };

  const handleNestedChange = (section, parentField, field, value) => {
    setCharges(prev => ({
      ...prev,
      [section]: {
        ...prev[section],
        [parentField]: {
          ...prev[section][parentField],
          [field]: value
        }
      }
    }));
  };

  const calculateDeliveryCharge = (distance, orderValue) => {
    if (!charges.delivery.enabled) return 0;

    // Check for free delivery
    if (charges.delivery.freeDelivery.enabled &&
      orderValue >= charges.delivery.freeDelivery.minimumOrder) {
      return 0;
    }

    // Calculate based on distance
    if (distance <= charges.delivery.baseKm) {
      return charges.delivery.baseCharge;
    } else {
      const extraKm = distance - charges.delivery.baseKm;
      return charges.delivery.baseCharge + (extraKm * charges.delivery.perKmCharge);
    }
  };

  const calculatePackagingCharge = (orderValue, itemCount) => {
    if (!charges.packaging.enabled) return 0;

    switch (charges.packaging.type) {
      case 'fixed':
        return charges.packaging.value;
      case 'percentage':
        return (orderValue * charges.packaging.value) / 100;
      case 'per_item':
        return itemCount * charges.packaging.value;
      default:
        return 0;
    }
  };

  const calculateGST = (orderValue) => {
    if (!charges.gst.enabled) return 0;
    return (orderValue * charges.gst.percentage) / 100;
  };

  const handleSnackbarClose = () => {
    setSnackbar(prev => ({ ...prev, open: false }));
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="80vh">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3, bgcolor: '#f7fafd', minHeight: '100vh', mt: 2 }}>
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={handleSnackbarClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert onClose={handleSnackbarClose} severity={snackbar.severity}>
          {snackbar.message}
        </Alert>
      </Snackbar>

      {/* Header */}
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={4}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 700, color: 'primary.main', mb: 1 }}>
            Charges Management
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Configure packaging charges, delivery charges, and free delivery settings
          </Typography>
        </Box>
        <Box display="flex" gap={2}>
          <Tooltip title="Refresh Settings">
            <IconButton onClick={fetchCharges} color="primary">
              <RefreshIcon />
            </IconButton>
          </Tooltip>
          <Button
            variant="contained"
            startIcon={<SaveIcon />}
            onClick={handleSave}
            disabled={saving}
            sx={{
              borderRadius: 2,
              fontWeight: 600,
              px: 3
            }}
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
        </Box>
      </Box>

      <Grid container spacing={3}>
        {/* Packaging Charges */}
        <Grid item xs={12} md={6}>
          <Card sx={{ height: '100%', borderRadius: 3 }}>
            <CardHeader
              avatar={<PackageIcon color="primary" />}
              title="Packaging Charges"
              subheader="Configure how packaging charges are calculated"
              action={
                <FormControlLabel
                  control={
                    <Switch
                      checked={charges.packaging.enabled}
                      onChange={(e) => handleChargesChange('packaging', 'enabled', e.target.checked)}
                      color="primary"
                    />
                  }
                  label="Enable"
                />
              }
            />
            <CardContent>
              <FormControl fullWidth sx={{ mb: 3 }}>
                <InputLabel>Charge Type</InputLabel>
                <Select
                  value={charges.packaging.type}
                  label="Charge Type"
                  onChange={(e) => handleChargesChange('packaging', 'type', e.target.value)}
                  disabled={!charges.packaging.enabled}
                >
                  <MenuItem value="fixed">Fixed Amount</MenuItem>
                  <MenuItem value="percentage">Percentage of Order</MenuItem>
                  <MenuItem value="per_item">Per Item</MenuItem>
                </Select>
              </FormControl>

              <TextField
                fullWidth
                label={
                  charges.packaging.type === 'fixed' ? 'Fixed Amount (₹)' :
                    charges.packaging.type === 'percentage' ? 'Percentage (%)' :
                      'Amount per Item (₹)'
                }
                type="number"
                value={charges.packaging.value}
                onChange={(e) => handleChargesChange('packaging', 'value', parseFloat(e.target.value) || 0)}
                disabled={!charges.packaging.enabled}
                InputProps={{
                  startAdornment: charges.packaging.type === 'percentage' ?
                    <InputAdornment position="start">%</InputAdornment> :
                    <InputAdornment position="start">₹</InputAdornment>
                }}
                sx={{ mb: 3 }}
              />

              <TextField
                fullWidth
                label="Description"
                multiline
                rows={2}
                value={charges.packaging.description}
                onChange={(e) => handleChargesChange('packaging', 'description', e.target.value)}
                disabled={!charges.packaging.enabled}
                sx={{ mb: 3 }}
              />

              {/* Example Calculation */}
              <Accordion sx={{ mt: 2 }}>
                <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                  <Typography variant="subtitle2" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <CalculateIcon fontSize="small" />
                    Example Calculation
                  </Typography>
                </AccordionSummary>
                <AccordionDetails>
                  <Box sx={{ p: 2, bgcolor: 'grey.50', borderRadius: 1 }}>
                    <Typography variant="body2" sx={{ mb: 1 }}>
                      <strong>Sample Order:</strong> ₹500 order with 3 items
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Packaging Charge: ₹{calculatePackagingCharge(500, 3).toFixed(2)}
                    </Typography>
                  </Box>
                </AccordionDetails>
              </Accordion>
            </CardContent>
          </Card>
        </Grid>

        {/* Delivery Charges */}
        <Grid item xs={12} md={6}>
          <Card sx={{ height: '100%', borderRadius: 3 }}>
            <CardHeader
              avatar={<DeliveryIcon color="primary" />}
              title="Delivery Charges"
              subheader="Configure delivery charges based on distance"
              action={
                <FormControlLabel
                  control={
                    <Switch
                      checked={charges.delivery.enabled}
                      onChange={(e) => handleChargesChange('delivery', 'enabled', e.target.checked)}
                      color="primary"
                    />
                  }
                  label="Enable"
                />
              }
            />
            <CardContent>
              <Grid container spacing={2}>
                <Grid item xs={6}>
                  <TextField
                    fullWidth
                    label="Base Distance (km)"
                    type="number"
                    value={charges.delivery.baseKm}
                    onChange={(e) => handleChargesChange('delivery', 'baseKm', parseFloat(e.target.value) || 0)}
                    disabled={!charges.delivery.enabled}
                    sx={{ mb: 2 }}
                  />
                </Grid>
                <Grid item xs={6}>
                  <TextField
                    fullWidth
                    label="Base Charge (₹)"
                    type="number"
                    value={charges.delivery.baseCharge}
                    onChange={(e) => handleChargesChange('delivery', 'baseCharge', parseFloat(e.target.value) || 0)}
                    disabled={!charges.delivery.enabled}
                    InputProps={{
                      startAdornment: <InputAdornment position="start">₹</InputAdornment>
                    }}
                    sx={{ mb: 2 }}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Per KM Charge (₹)"
                    type="number"
                    value={charges.delivery.perKmCharge}
                    onChange={(e) => handleChargesChange('delivery', 'perKmCharge', parseFloat(e.target.value) || 0)}
                    disabled={!charges.delivery.enabled}
                    InputProps={{
                      startAdornment: <InputAdornment position="start">₹</InputAdornment>
                    }}
                    sx={{ mb: 3 }}
                  />
                </Grid>
              </Grid>

              <Divider sx={{ my: 2 }} />

              {/* Free Delivery Settings */}
              <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                <InfoIcon fontSize="small" />
                Free Delivery
              </Typography>

              <FormControlLabel
                control={
                  <Switch
                    checked={charges.delivery.freeDelivery.enabled}
                    onChange={(e) => handleNestedChange('delivery', 'freeDelivery', 'enabled', e.target.checked)}
                    color="primary"
                  />
                }
                label="Enable Free Delivery"
                sx={{ mb: 2 }}
              />

              <TextField
                fullWidth
                label="Minimum Order Value (₹)"
                type="number"
                value={charges.delivery.freeDelivery.minimumOrder}
                onChange={(e) => handleNestedChange('delivery', 'freeDelivery', 'minimumOrder', parseFloat(e.target.value) || 0)}
                disabled={!charges.delivery.freeDelivery.enabled || !charges.delivery.enabled}
                InputProps={{
                  startAdornment: <InputAdornment position="start">₹</InputAdornment>
                }}
                sx={{ mb: 3 }}
              />

              <TextField
                fullWidth
                label="Description"
                multiline
                rows={2}
                value={charges.delivery.description}
                onChange={(e) => handleChargesChange('delivery', 'description', e.target.value)}
                disabled={!charges.delivery.enabled}
                sx={{ mb: 3 }}
              />

              {/* Example Calculation */}
              <Accordion sx={{ mt: 2 }}>
                <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                  <Typography variant="subtitle2" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <CalculateIcon fontSize="small" />
                    Example Calculation
                  </Typography>
                </AccordionSummary>
                <AccordionDetails>
                  <Box sx={{ p: 2, bgcolor: 'grey.50', borderRadius: 1 }}>
                    <Typography variant="body2" sx={{ mb: 1 }}>
                      <strong>Sample Delivery:</strong> 8km distance, ₹500 order
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Delivery Charge: ₹{calculateDeliveryCharge(8, 500).toFixed(2)}
                    </Typography>
                    {charges.delivery.freeDelivery.enabled && (
                      <Typography variant="body2" color="success.main" sx={{ mt: 1 }}>
                        Free delivery available for orders ≥ ₹{charges.delivery.freeDelivery.minimumOrder}
                      </Typography>
                    )}
                  </Box>
                </AccordionDetails>
              </Accordion>
            </CardContent>
          </Card>
        </Grid>

        {/* Summary Card */}
        <Grid item xs={12}>
          <Paper sx={{ p: 3, borderRadius: 3, bgcolor: 'primary.light', color: 'white' }}>
            <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
              <SettingsIcon />
              Current Settings Summary
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} md={4}>
                <Box sx={{ mb: 2 }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1 }}>
                    Packaging Charges
                  </Typography>
                  <Chip
                    label={charges.packaging.enabled ? 'Enabled' : 'Disabled'}
                    color={charges.packaging.enabled ? 'success' : 'default'}
                    size="small"
                    sx={{ mr: 1 }}
                  />
                  {charges.packaging.enabled && (
                    <Typography variant="body2" sx={{ mt: 1, opacity: 0.9 }}>
                      {charges.packaging.type === 'fixed' && `Fixed: ₹${charges.packaging.value}`}
                      {charges.packaging.type === 'percentage' && `Percentage: ${charges.packaging.value}%`}
                      {charges.packaging.type === 'per_item' && `Per Item: ₹${charges.packaging.value}`}
                    </Typography>
                  )}
                </Box>
              </Grid>
              <Grid item xs={12} md={4}>
                <Box sx={{ mb: 2 }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1 }}>
                    Delivery Charges
                  </Typography>
                  <Chip
                    label={charges.delivery.enabled ? 'Enabled' : 'Disabled'}
                    color={charges.delivery.enabled ? 'success' : 'default'}
                    size="small"
                    sx={{ mr: 1 }}
                  />
                  {charges.delivery.enabled && (
                    <Typography variant="body2" sx={{ mt: 1, opacity: 0.9 }}>
                      Base: ₹{charges.delivery.baseCharge} for {charges.delivery.baseKm}km<br />
                      Additional: ₹{charges.delivery.perKmCharge}/km
                      {charges.delivery.freeDelivery.enabled && (
                        <><br />Free delivery: ≥₹{charges.delivery.freeDelivery.minimumOrder}</>
                      )}
                    </Typography>
                  )}
                </Box>
              </Grid>
              <Grid item xs={12} md={4}>
                <Box sx={{ mb: 2 }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1 }}>
                    GST
                  </Typography>
                  <Chip
                    label={charges.gst.enabled ? 'Enabled' : 'Disabled'}
                    color={charges.gst.enabled ? 'success' : 'default'}
                    size="small"
                    sx={{ mr: 1 }}
                  />
                  {charges.gst.enabled && (
                    <Typography variant="body2" sx={{ mt: 1, opacity: 0.9 }}>
                      Rate: {charges.gst.percentage}%
                    </Typography>
                  )}
                </Box>
              </Grid>
            </Grid>
          </Paper>
        </Grid>

        {/* GST Configuration Card */}
        <Grid item xs={12}>
          <Card sx={{ borderRadius: 3 }}>
            <CardHeader
              avatar={<CalculateIcon color="primary" />}
              title="GST Configuration"
              subheader="Configure Goods and Services Tax settings"
              action={
                <FormControlLabel
                  control={
                    <Switch
                      checked={charges.gst.enabled}
                      onChange={(e) => handleChargesChange('gst', 'enabled', e.target.checked)}
                      color="primary"
                    />
                  }
                  label="Enable"
                />
              }
            />
            <CardContent>
              <Grid container spacing={3}>
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="GST Percentage (%)"
                    type="number"
                    value={charges.gst.percentage}
                    onChange={(e) => handleChargesChange('gst', 'percentage', parseFloat(e.target.value) || 0)}
                    disabled={!charges.gst.enabled}
                    InputProps={{
                      startAdornment: <InputAdornment position="start">%</InputAdornment>
                    }}
                    sx={{ mb: 3 }}
                  />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Description"
                    value={charges.gst.description}
                    onChange={(e) => handleChargesChange('gst', 'description', e.target.value)}
                    disabled={!charges.gst.enabled}
                    sx={{ mb: 3 }}
                  />
                </Grid>
              </Grid>

              {/* Example Calculation */}
              <Accordion sx={{ mt: 2 }}>
                <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                  <Typography variant="subtitle2" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <CalculateIcon fontSize="small" />
                    Example GST Calculation
                  </Typography>
                </AccordionSummary>
                <AccordionDetails>
                  <Box sx={{ p: 2, bgcolor: 'grey.50', borderRadius: 1 }}>
                    <Typography variant="body2" sx={{ mb: 1 }}>
                      <strong>Sample Order:</strong> ₹500 order
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      GST ({charges.gst.percentage}%): ₹{calculateGST(500).toFixed(2)}
                    </Typography>
                  </Box>
                </AccordionDetails>
              </Accordion>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default Charges; 