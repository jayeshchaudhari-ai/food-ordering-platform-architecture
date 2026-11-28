import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Button,
  Card,
  CardContent,
  CardActions,
  IconButton,
  Chip,
  Alert,
  CircularProgress,
  Divider,
  Grid,
  Fab,
  Tooltip
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  LocationOn as LocationIcon,
  Star as StarIcon,
  StarBorder as StarBorderIcon
} from '@mui/icons-material';
import { useSelector } from 'react-redux';
import api from '../utils/axiosConfig';
import { API_BASE_URL } from "../config";
import AddAddressDialog from './AddAddressDialog';

const AddressManagement = () => {
  const { userData } = useSelector(state => state.user);
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [openDialog, setOpenDialog] = useState(false);
  const [editingAddress, setEditingAddress] = useState(null);

  useEffect(() => {
    if (userData?._id) {
      fetchAddresses();
    }
  }, [userData]);

  const fetchAddresses = async () => {
    try {
      setLoading(true);
      const response = await api.get(`${API_BASE_URL}/addresses/customer/${userData._id}`);
      setAddresses(response.data.data || []);
    } catch (error) {
      console.error('Error fetching addresses:', error);
      setError('Failed to load addresses');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDialog = (address = null) => {
    setEditingAddress(address);
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEditingAddress(null);
  };

  const handleDeleteAddress = async (addressId) => {
    if (!window.confirm('Are you sure you want to delete this address?')) return;

    try {
      setLoading(true);
      await api.delete(`${API_BASE_URL}/addresses/delete/${addressId}`);
      fetchAddresses();
      setError(null);
    } catch (error) {
      console.error('Error deleting address:', error);
      setError('Failed to delete address');
    } finally {
      setLoading(false);
    }
  };

  const handleSetDefault = async (addressId) => {
    try {
      setLoading(true);
      await api.patch(`${API_BASE_URL}/addresses/set-default/${addressId}`, {
        customerId: userData._id
      });
      fetchAddresses();
      setError(null);
    } catch (error) {
      console.error('Error setting default address:', error);
      setError('Failed to set default address');
    } finally {
      setLoading(false);
    }
  };

  if (!userData || !userData._id) {
    return (
      <Box sx={{ p: 3, textAlign: 'center' }}>
        <Typography variant="h6" color="text.secondary">
          Please login to manage your addresses
        </Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3, pb: 10 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: 600, color: 'primary.main' }}>
          My Addresses
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => handleOpenDialog()}
          sx={{ borderRadius: 2 }}
        >
          Add New Address
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {loading && addresses.length === 0 ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      ) : addresses.length === 0 ? (
        <Card sx={{ textAlign: 'center', py: 4 }}>
          <CardContent>
            <LocationIcon sx={{ fontSize: 60, color: 'text.secondary', mb: 2 }} />
            <Typography variant="h6" color="text.secondary" gutterBottom>
              No addresses found
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Add your first delivery address to get started
            </Typography>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => handleOpenDialog()}
            >
              Add Address
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Grid container spacing={2}>
          {addresses.map((address) => (
            <Grid item xs={12} sm={6} md={4} key={address._id}>
              <Card
                sx={{
                  height: '100%',
                  position: 'relative',
                  border: address.isDefault ? '2px solid #1976d2' : '1px solid #e0e0e0',
                  '&:hover': {
                    boxShadow: 4,
                    transform: 'translateY(-2px)',
                    transition: 'all 0.3s ease'
                  }
                }}
              >
                {address.isDefault && (
                  <Chip
                    icon={<StarIcon />}
                    label="Default"
                    color="primary"
                    size="small"
                    sx={{
                      position: 'absolute',
                      top: 8,
                      right: 8,
                      zIndex: 1
                    }}
                  />
                )}

                <CardContent sx={{ pb: 1 }}>
                  <Typography variant="h6" gutterBottom sx={{ fontWeight: 600 }}>
                    {address.addressName}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    {address.fullAddress}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {address.street}, {address.city}, {address.state} {address.zipCode}
                  </Typography>
                </CardContent>

                <Divider sx={{ mx: 2 }} />

                <CardActions sx={{ justifyContent: 'space-between', px: 2, py: 1 }}>
                  <Box>
                    {!address.isDefault && (
                      <Tooltip title="Set as default">
                        <IconButton
                          size="small"
                          onClick={() => handleSetDefault(address._id)}
                          disabled={loading}
                        >
                          <StarBorderIcon />
                        </IconButton>
                      </Tooltip>
                    )}
                    <Tooltip title="Edit address">
                      <IconButton
                        size="small"
                        onClick={() => handleOpenDialog(address)}
                        disabled={loading}
                      >
                        <EditIcon />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Delete address">
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => handleDeleteAddress(address._id)}
                        disabled={loading}
                      >
                        <DeleteIcon />
                      </IconButton>
                    </Tooltip>
                  </Box>
                </CardActions>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {/* Add/Edit Address Dialog */}
      <AddAddressDialog
        open={openDialog}
        onClose={handleCloseDialog}
        onAddressSaved={() => {
          fetchAddresses();
        }}
        initialAddress={editingAddress}
      />

      {/* Floating Action Button for quick add */}
      <Fab
        color="primary"
        aria-label="add address"
        sx={{
          position: 'fixed',
          bottom: 80,
          right: 16,
          zIndex: 1000
        }}
        onClick={() => handleOpenDialog()}
      >
        <AddIcon />
      </Fab>
    </Box>
  );
};

export default AddressManagement; 