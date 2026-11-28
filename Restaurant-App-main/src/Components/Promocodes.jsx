import api from '../utils/axiosConfig';
import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Switch,
  FormControlLabel,
  Grid,
  Card,
  CardContent,
  CardActions,
  IconButton,
  Chip,
  Alert,
  Snackbar,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Tooltip,
  Fab
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  ContentCopy as CopyIcon,
  Visibility as ViewIcon
} from '@mui/icons-material';
import { DateTimePicker } from '@mui/x-date-pickers/DateTimePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import axios from '../utils/axiosConfig';
import { API_BASE_URL } from '../config';

const Promocodes = () => {
  const [promocodes, setPromocodes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openDialog, setOpenDialog] = useState(false);
  const [editingPromocode, setEditingPromocode] = useState(null);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
  const [viewMode, setViewMode] = useState('table'); // 'table' or 'card'

  // Form state
  const [formData, setFormData] = useState({
    code: '',
    description: '',
    discountType: 'percentage',
    discountValue: '',
    minimumOrderAmount: '',
    maximumDiscount: '',
    validFrom: new Date(),
    validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
    usageLimit: '',
    isActive: true
  });

  useEffect(() => {
    fetchPromocodes();
  }, []);

  const fetchPromocodes = async () => {
    try {
      setLoading(true);
      const response = await api.get(`${API_BASE_URL}/promocodes/admin`);
      setPromocodes(response.data.data || []);
    } catch (error) {
      console.error('Error fetching promocodes:', error);
      showSnackbar('Failed to fetch promocodes', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDialog = (promocode = null) => {
    if (promocode) {
      setEditingPromocode(promocode);
      setFormData({
        code: promocode.code,
        description: promocode.description,
        discountType: promocode.discountType,
        discountValue: promocode.discountValue,
        minimumOrderAmount: promocode.minimumOrderAmount || '',
        maximumDiscount: promocode.maximumDiscount || '',
        validFrom: promocode.validFrom ? new Date(promocode.validFrom) : new Date(),
        validUntil: promocode.validUntil ? new Date(promocode.validUntil) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        usageLimit: promocode.usageLimit || '',
        isActive: promocode.isActive
      });
    } else {
      setEditingPromocode(null);
      setFormData({
        code: '',
        description: '',
        discountType: 'percentage',
        discountValue: '',
        minimumOrderAmount: '',
        maximumDiscount: '',
        validFrom: new Date(),
        validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        usageLimit: '',
        isActive: true
      });
    }
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEditingPromocode(null);
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSubmit = async () => {
    try {
      const submitData = {
        ...formData,
        code: formData.code.toUpperCase(),
        discountValue: Number(formData.discountValue),
        minimumOrderAmount: formData.minimumOrderAmount ? Number(formData.minimumOrderAmount) : 0,
        maximumDiscount: formData.maximumDiscount ? Number(formData.maximumDiscount) : null,
        usageLimit: formData.usageLimit ? Number(formData.usageLimit) : null,
        validFrom: formData.validFrom instanceof Date ? formData.validFrom.toISOString() : formData.validFrom,
        validUntil: formData.validUntil instanceof Date ? formData.validUntil.toISOString() : formData.validUntil
      };

      if (editingPromocode) {
        await api.put(`${API_BASE_URL}/promocodes/admin/${editingPromocode._id}`, submitData);
        showSnackbar('Promocode updated successfully', 'success');
      } else {
        await api.post(`${API_BASE_URL}/promocodes/admin`, submitData);
        showSnackbar('Promocode created successfully', 'success');
      }

      handleCloseDialog();
      fetchPromocodes();
    } catch (error) {
      console.error('Error saving promocode:', error);
      const message = error.response?.data?.message || 'Failed to save promocode';
      showSnackbar(message, 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this promocode?')) {
      return;
    }

    try {
      await api.delete(`${API_BASE_URL}/promocodes/admin/${id}`);
      showSnackbar('Promocode deleted successfully', 'success');
      fetchPromocodes();
    } catch (error) {
      console.error('Error deleting promocode:', error);
      showSnackbar('Failed to delete promocode', 'error');
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    showSnackbar('Code copied to clipboard', 'success');
  };

  const showSnackbar = (message, severity = 'success') => {
    setSnackbar({ open: true, message, severity });
  };

  const getStatusChip = (promocode) => {
    const now = new Date();
    let isExpired = false;
    let isNotYetValid = false;
    
    try {
      if (promocode.validUntil) {
        const validUntil = new Date(promocode.validUntil);
        isExpired = !isNaN(validUntil.getTime()) && now > validUntil;
      }
      
      if (promocode.validFrom) {
        const validFrom = new Date(promocode.validFrom);
        isNotYetValid = !isNaN(validFrom.getTime()) && now < validFrom;
      }
    } catch (error) {
      console.error('Error parsing dates:', error);
    }
    
    const isUsageLimitReached = promocode.usageLimit && promocode.usedCount >= promocode.usageLimit;

    if (!promocode.isActive) {
      return <Chip label="Inactive" color="default" size="small" />;
    } else if (isExpired) {
      return <Chip label="Expired" color="error" size="small" />;
    } else if (isNotYetValid) {
      return <Chip label="Not Yet Valid" color="warning" size="small" />;
    } else if (isUsageLimitReached) {
      return <Chip label="Usage Limit Reached" color="error" size="small" />;
    } else {
      return <Chip label="Active" color="success" size="small" />;
    }
  };

  const formatDate = (date) => {
    if (!date) return 'Not set';
    try {
      const dateObj = new Date(date);
      if (isNaN(dateObj.getTime())) {
        return 'Invalid date';
      }
      return dateObj.toLocaleString();
    } catch (error) {
      return 'Invalid date';
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <Typography>Loading promocodes...</Typography>
      </Box>
    );
  }

  return (
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      <Box p={3} mt={7}>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
          <Typography variant="h4" component="h1">
            Promocodes Management
          </Typography>
          <Box>
            <Button
              variant="outlined"
              onClick={() => setViewMode(viewMode === 'table' ? 'card' : 'table')}
              sx={{ mr: 2 }}
            >
              {viewMode === 'table' ? 'Card View' : 'Table View'}
            </Button>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => handleOpenDialog()}
            >
              Add Promocode
            </Button>
          </Box>
        </Box>

        {viewMode === 'table' ? (
          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Code</TableCell>
                  <TableCell>Description</TableCell>
                  <TableCell>Discount</TableCell>
                  <TableCell>Min Order</TableCell>
                  <TableCell>Valid From</TableCell>
                  <TableCell>Valid Until</TableCell>
                  <TableCell>Usage</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {promocodes.map((promocode) => (
                  <TableRow key={promocode._id}>
                    <TableCell>
                      <Box display="flex" alignItems="center">
                        <Typography variant="body2" sx={{ fontFamily: 'monospace', mr: 1 }}>
                          {promocode.code}
                        </Typography>
                        <Tooltip title="Copy code">
                          <IconButton size="small" onClick={() => copyToClipboard(promocode.code)}>
                            <CopyIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </TableCell>
                    <TableCell>{promocode.description}</TableCell>
                    <TableCell>
                      {promocode.discountType === 'percentage' 
                        ? `${promocode.discountValue}%`
                        : `₹${promocode.discountValue}`
                      }
                      {promocode.maximumDiscount && (
                        <Typography variant="caption" display="block" color="text.secondary">
                          Max: ₹{promocode.maximumDiscount}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      {promocode.minimumOrderAmount > 0 
                        ? `₹${promocode.minimumOrderAmount}`
                        : 'No minimum'
                      }
                    </TableCell>
                    <TableCell>{formatDate(promocode.validFrom)}</TableCell>
                    <TableCell>{formatDate(promocode.validUntil)}</TableCell>
                    <TableCell>
                      {promocode.usedCount}
                      {promocode.usageLimit && ` / ${promocode.usageLimit}`}
                    </TableCell>
                    <TableCell>{getStatusChip(promocode)}</TableCell>
                    <TableCell>
                      <Tooltip title="Edit">
                        <IconButton onClick={() => handleOpenDialog(promocode)}>
                          <EditIcon />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete">
                        <IconButton onClick={() => handleDelete(promocode._id)} color="error">
                          <DeleteIcon />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        ) : (
          <Grid container spacing={3}>
            {promocodes.map((promocode) => (
              <Grid item xs={12} sm={6} md={4} key={promocode._id}>
                <Card>
                  <CardContent>
                    <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={2}>
                      <Box>
                        <Typography variant="h6" component="h2" sx={{ fontFamily: 'monospace' }}>
                          {promocode.code}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {promocode.description}
                        </Typography>
                      </Box>
                      <IconButton size="small" onClick={() => copyToClipboard(promocode.code)}>
                        <CopyIcon />
                      </IconButton>
                    </Box>
                    
                    <Box mb={2}>
                      <Typography variant="h6" color="primary">
                        {promocode.discountType === 'percentage' 
                          ? `${promocode.discountValue}% OFF`
                          : `₹${promocode.discountValue} OFF`
                        }
                      </Typography>
                      {promocode.maximumDiscount && (
                        <Typography variant="caption" color="text.secondary">
                          Max discount: ₹{promocode.maximumDiscount}
                        </Typography>
                      )}
                    </Box>

                    <Box mb={2}>
                      <Typography variant="body2">
                        Min Order: {promocode.minimumOrderAmount > 0 
                          ? `₹${promocode.minimumOrderAmount}`
                          : 'No minimum'
                        }
                      </Typography>
                      <Typography variant="body2">
                        Usage: {promocode.usedCount}
                        {promocode.usageLimit && ` / ${promocode.usageLimit}`}
                      </Typography>
                    </Box>

                    <Box mb={2}>
                      <Typography variant="caption" display="block">
                        Valid From: {formatDate(promocode.validFrom)}
                      </Typography>
                      <Typography variant="caption" display="block">
                        Valid Until: {formatDate(promocode.validUntil)}
                      </Typography>
                    </Box>

                    <Box display="flex" justifyContent="space-between" alignItems="center">
                      {getStatusChip(promocode)}
                      <Box>
                        <Tooltip title="Edit">
                          <IconButton size="small" onClick={() => handleOpenDialog(promocode)}>
                            <EditIcon />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Delete">
                          <IconButton size="small" onClick={() => handleDelete(promocode._id)} color="error">
                            <DeleteIcon />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        )}

        {/* Add/Edit Dialog */}
        <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="md" fullWidth>
          <DialogTitle>
            {editingPromocode ? 'Edit Promocode' : 'Add New Promocode'}
          </DialogTitle>
          <DialogContent>
            <Grid container spacing={2} sx={{ mt: 1 }}>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Promocode Code"
                  value={formData.code}
                  onChange={(e) => handleInputChange('code', e.target.value)}
                  placeholder="e.g., WELCOME20"
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth>
                  <InputLabel>Discount Type</InputLabel>
                  <Select
                    value={formData.discountType}
                    onChange={(e) => handleInputChange('discountType', e.target.value)}
                  >
                    <MenuItem value="percentage">Percentage</MenuItem>
                    <MenuItem value="fixed">Fixed Amount</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Description"
                  value={formData.description}
                  onChange={(e) => handleInputChange('description', e.target.value)}
                  placeholder="e.g., Welcome discount for new customers"
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label={`Discount Value ${formData.discountType === 'percentage' ? '(%)' : '(₹)'}`}
                  type="number"
                  value={formData.discountValue}
                  onChange={(e) => handleInputChange('discountValue', e.target.value)}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Minimum Order Amount (₹)"
                  type="number"
                  value={formData.minimumOrderAmount}
                  onChange={(e) => handleInputChange('minimumOrderAmount', e.target.value)}
                />
              </Grid>
              {formData.discountType === 'percentage' && (
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Maximum Discount (₹)"
                    type="number"
                    value={formData.maximumDiscount}
                    onChange={(e) => handleInputChange('maximumDiscount', e.target.value)}
                    helperText="Leave empty for no limit"
                  />
                </Grid>
              )}
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Usage Limit"
                  type="number"
                  value={formData.usageLimit}
                  onChange={(e) => handleInputChange('usageLimit', e.target.value)}
                  helperText="Leave empty for unlimited"
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <DateTimePicker
                  label="Valid From"
                  value={formData.validFrom}
                  onChange={(newValue) => handleInputChange('validFrom', newValue)}
                  slotProps={{ textField: { fullWidth: true } }}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <DateTimePicker
                  label="Valid Until"
                  value={formData.validUntil}
                  onChange={(newValue) => handleInputChange('validUntil', newValue)}
                  slotProps={{ textField: { fullWidth: true } }}
                />
              </Grid>
              <Grid item xs={12}>
                <FormControlLabel
                  control={
                    <Switch
                      checked={formData.isActive}
                      onChange={(e) => handleInputChange('isActive', e.target.checked)}
                    />
                  }
                  label="Active"
                />
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleCloseDialog}>Cancel</Button>
            <Button onClick={handleSubmit} variant="contained">
              {editingPromocode ? 'Update' : 'Create'}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Snackbar */}
        <Snackbar
          open={snackbar.open}
          autoHideDuration={6000}
          onClose={() => setSnackbar({ ...snackbar, open: false })}
        >
          <Alert
            onClose={() => setSnackbar({ ...snackbar, open: false })}
            severity={snackbar.severity}
          >
            {snackbar.message}
          </Alert>
        </Snackbar>
      </Box>
    </LocalizationProvider>
  );
};

export default Promocodes; 