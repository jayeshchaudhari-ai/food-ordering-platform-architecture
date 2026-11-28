import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Button,
  Card,
  CardContent,
  Chip,
  Alert,
  CircularProgress,
  Divider,
  IconButton,
  Tooltip,
  Grid
} from '@mui/material';
import {
  Add as AddIcon,
  LocationOn as LocationIcon,
  Star as StarIcon,
  Edit as EditIcon,
  Home as HomeIcon,
  Work as WorkIcon
} from '@mui/icons-material';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import api from '../utils/axiosConfig';
import AddAddressDialog from './AddAddressDialog';
import { API_BASE_URL } from "../config";

const LocationSelector = ({
  onAddressSelect,
  selectedAddressId = null,
  showAddButton = true,
  title = "Select Delivery Address"
}) => {
  const { userData } = useSelector(state => state.user);
  const navigate = useNavigate();
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [openAddressDialog, setOpenAddressDialog] = useState(false);
  const [selectedAddress, setSelectedAddress] = useState(selectedAddressId);
  const [editingAddress, setEditingAddress] = useState(null);

  useEffect(() => {
    if (userData?._id) {
      fetchAddresses();
    }
  }, [userData]);

  useEffect(() => {
    setSelectedAddress(selectedAddressId);
  }, [selectedAddressId]);

  const fetchAddresses = async () => {
    try {
      setLoading(true);
      const response = await api.get(`${API_BASE_URL}/addresses/customer/${userData._id}`);
      const fetchedAddresses = response.data.data || [];
      setAddresses(fetchedAddresses);

      // Auto-select default address if no address is selected
      if (!selectedAddress && fetchedAddresses.length > 0) {
        const defaultAddress = fetchedAddresses.find(addr => addr.isDefault);
        if (defaultAddress) {
          setSelectedAddress(defaultAddress._id);
          onAddressSelect(defaultAddress);
        }
      }
    } catch (error) {
      console.error('Error fetching addresses:', error);
      setError('Failed to load addresses');
    } finally {
      setLoading(false);
    }
  };

  const handleAddressSelect = (address) => {
    setSelectedAddress(address._id);
    onAddressSelect(address);
  };

  const handleAddNewAddress = () => {
    setOpenAddressDialog(true);
  };

  const handleCloseAddressDialog = () => {
    setOpenAddressDialog(false);
    fetchAddresses(); // Refresh addresses after adding/editing
  };

  if (!userData || !userData._id) {
    return (
      <Box sx={{ p: 2, textAlign: 'center' }}>
        <Typography variant="body2" color="text.secondary" gutterBottom>
          Please login to select delivery address
        </Typography>
        <Button
          variant="outlined"
          size="small"
          onClick={() => navigate('/Login')}
          sx={{ mt: 1 }}
        >
          Go to Login
        </Button>
      </Box>
    );
  }

  if (loading && addresses.length === 0) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="h6" sx={{ fontWeight: 700, fontSize: 18 }}>
          {title}
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      <Grid container spacing={2}>
        {/* Add New Address Card */}
        {showAddButton && (
          <Grid item xs={12} sm={6} md={4}>
            <Card
              sx={{
                height: '100%',
                minHeight: 140,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                border: '2px dashed #1976d2',
                bgcolor: 'rgba(25, 118, 210, 0.04)',
                boxShadow: 'none',
                transition: 'all 0.2s',
                '&:hover': {
                  bgcolor: 'rgba(25, 118, 210, 0.08)',
                  transform: 'translateY(-2px)'
                }
              }}
              onClick={handleAddNewAddress}
            >
              <AddIcon sx={{ fontSize: 40, color: '#1976d2', mb: 1 }} />
              <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#1976d2' }}>
                Add New Address
              </Typography>
            </Card>
          </Grid>
        )}

        {/* Address Cards */}
        {addresses.map((address) => (
          <Grid item xs={12} sm={6} md={4} key={address._id}>
            <Card
              onClick={() => handleAddressSelect(address)}
              sx={{
                height: '100%',
                minHeight: 140,
                position: 'relative',
                cursor: 'pointer',
                border: selectedAddress === address._id ? '2px solid #1976d2' : '1px solid #e0e0e0',
                bgcolor: selectedAddress === address._id ? '#f3f8ff' : 'white',
                boxShadow: selectedAddress === address._id ? '0 4px 12px rgba(25, 118, 210, 0.15)' : '0 2px 4px rgba(0,0,0,0.05)',
                transition: 'all 0.2s ease',
                '&:hover': {
                  borderColor: '#1976d2',
                  transform: 'translateY(-2px)',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                }
              }}
            >
              {address.isDefault && (
                <Box sx={{
                  position: 'absolute',
                  top: 0,
                  right: 0,
                  bgcolor: '#1976d2',
                  color: '#fff',
                  px: 1,
                  py: 0.5,
                  borderBottomLeftRadius: 8,
                  fontSize: 10,
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 0.5
                }}>
                  <StarIcon sx={{ fontSize: 12 }} /> DEFAULT
                </Box>
              )}

              <CardContent sx={{ p: 2, height: '100%', display: 'flex', flexDirection: 'column' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                  {address.addressName.toLowerCase().includes('home') ? (
                    <HomeIcon sx={{ color: '#1976d2' }} />
                  ) : address.addressName.toLowerCase().includes('work') || address.addressName.toLowerCase().includes('office') ? (
                    <WorkIcon sx={{ color: '#ed6c02' }} />
                  ) : (
                    <LocationIcon sx={{ color: '#666' }} />
                  )}
                  <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#333' }}>
                    {address.addressName}
                  </Typography>
                </Box>

                <Typography variant="body2" sx={{ color: '#555', mb: 0.5, flex: 1, lineHeight: 1.4 }}>
                  {address.fullAddress}
                </Typography>

                <Typography variant="caption" sx={{ color: '#888', fontWeight: 500 }}>
                  {address.street}, {address.city} - {address.zipCode}
                </Typography>

                <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 1 }}>
                  <Tooltip title="Edit">
                    <IconButton
                      size="small"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingAddress(address);
                        setOpenAddressDialog(true);
                      }}
                      sx={{
                        color: '#1976d2',
                        bgcolor: 'rgba(25, 118, 210, 0.05)',
                        '&:hover': { bgcolor: 'rgba(25, 118, 210, 0.1)' }
                      }}
                    >
                      <EditIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Add/Edit Address Dialog */}
      <AddAddressDialog
        open={openAddressDialog}
        onClose={() => {
          setOpenAddressDialog(false);
          setEditingAddress(null);
        }}
        onAddressSaved={() => {
          fetchAddresses();
          setEditingAddress(null);
        }}
        initialAddress={editingAddress}
      />
    </Box>
  );
};

export default LocationSelector; 