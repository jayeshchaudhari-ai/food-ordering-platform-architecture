import React, { useState, useEffect } from 'react';
import {
    Box,
    Typography,
    Button,
    Dialog,
    TextField,
    FormControlLabel,
    Checkbox,
    IconButton,
    Grid,
    CircularProgress,
    useMediaQuery,
    useTheme,
    Slide,
    Snackbar,
    Alert
} from '@mui/material';
import {
    Close as CloseIcon,
} from '@mui/icons-material';
import { useSelector } from 'react-redux';
import api from '../utils/axiosConfig';
import AlternativeMapComponent from './AlternativeMapComponent';
import { API_BASE_URL } from "../config";

const Transition = React.forwardRef(function Transition(props, ref) {
    return <Slide direction="up" ref={ref} {...props} />;
});

const AddAddressDialog = ({ open, onClose, onAddressSaved, initialAddress = null }) => {
    const theme = useTheme();
    const fullScreen = useMediaQuery(theme.breakpoints.down('md'));
    const { userData } = useSelector(state => state.user);

    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState({});
    const [snackbar, setSnackbar] = useState({
        open: false,
        message: '',
        severity: 'success'
    });

    const [formData, setFormData] = useState({
        addressName: 'Home',
        fullAddress: '',
        street: '',
        city: '',
        state: 'Maharashtra',
        zipCode: '',
        coordinates: { lat: 0, lng: 0 },
        isDefault: false
    });

    useEffect(() => {
        if (initialAddress) {
            setFormData({
                addressName: initialAddress.addressName || 'Home',
                fullAddress: initialAddress.fullAddress || '',
                street: initialAddress.street || '',
                city: initialAddress.city || '',
                state: initialAddress.state || 'Maharashtra',
                zipCode: initialAddress.zipCode || '',
                coordinates: initialAddress.coordinates || { lat: 0, lng: 0 },
                isDefault: initialAddress.isDefault || false
            });
        } else {
            // Reset form when opening fresh
            setFormData({
                addressName: 'Home',
                fullAddress: '',
                street: '',
                city: '',
                state: 'Maharashtra',
                zipCode: '',
                coordinates: { lat: 0, lng: 0 },
                isDefault: false
            });
        }
        setErrors({});
    }, [initialAddress, open]);

    const handleLocationSelect = (locationData) => {
        setFormData(prev => ({
            ...prev,
            fullAddress: locationData.fullAddress,
            street: locationData.street,
            city: locationData.city,
            state: locationData.state || 'Maharashtra',
            zipCode: locationData.zipCode,
            coordinates: locationData.coordinates
        }));
        // Clear errors related to address fields when map updates them
        setErrors(prev => ({
            ...prev,
            fullAddress: null,
            street: null,
            city: null,
            state: null
        }));
    };

    const handleInputChange = (field, value) => {
        setFormData(prev => ({
            ...prev,
            [field]: value
        }));
        // Clear error for this field
        if (errors[field]) {
            setErrors(prev => ({
                ...prev,
                [field]: null
            }));
        }
    };

    const validateForm = () => {
        const newErrors = {};
        if (!formData.addressName.trim()) newErrors.addressName = 'Address name is required';
        if (!formData.fullAddress.trim()) newErrors.fullAddress = 'Please select a location on the map';
        if (!formData.street.trim()) newErrors.street = 'Street/Area is required';
        if (!formData.city.trim()) newErrors.city = 'City is required';
        if (!formData.state.trim()) newErrors.state = 'State is required';

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async () => {
        if (!validateForm()) {
            setSnackbar({
                open: true,
                message: 'Please fill in all required fields',
                severity: 'error'
            });
            return;
        }

        try {
            setLoading(true);
            const addressData = {
                ...formData,
                // Ensure zipCode is present even if empty in UI (backend requires it)
                zipCode: formData.zipCode || '425001',
                customerId: userData._id
            };

            if (initialAddress && initialAddress._id) {
                await api.put(`${API_BASE_URL}/addresses/update/${initialAddress._id}`, addressData);
            } else {
                await api.post(`${API_BASE_URL}/addresses/add`, addressData);
            }

            setSnackbar({
                open: true,
                message: 'Address saved successfully',
                severity: 'success'
            });

            if (onAddressSaved) {
                onAddressSaved();
            }
            // Delay close slightly to show success message
            setTimeout(() => {
                onClose();
            }, 500);

        } catch (error) {
            console.error('Error saving address:', error);
            setSnackbar({
                open: true,
                message: error.response?.data?.message || 'Failed to save address',
                severity: 'error'
            });
        } finally {
            setLoading(false);
        }
    };

    const handleCloseSnackbar = () => {
        setSnackbar(prev => ({ ...prev, open: false }));
    };

    return (
        <>
            <Dialog
                open={open}
                onClose={onClose}
                fullScreen={fullScreen}
                maxWidth="md"
                fullWidth
                TransitionComponent={Transition}
                PaperProps={{
                    sx: {
                        borderRadius: fullScreen ? 0 : 3,
                        overflow: 'hidden'
                    }
                }}
            >
                <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', maxHeight: '100vh', overflowY: 'auto' }}>
                    {/* Header */}
                    <Box sx={{
                        p: 2,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        borderBottom: '1px solid #eee',
                        bgcolor: '#fff',
                        position: 'sticky',
                        top: 0,
                        zIndex: 10
                    }}>
                        <Typography variant="h6" sx={{ fontWeight: 700 }}>
                            {initialAddress ? 'Edit Address' : 'Add New Address'}
                        </Typography>
                        <IconButton onClick={onClose} size="small">
                            <CloseIcon />
                        </IconButton>
                    </Box>

                    {/* Map Section */}
                    <Box sx={{
                        height: 300,
                        bgcolor: '#f5f5f5',
                        position: 'relative'
                    }}>
                        <AlternativeMapComponent
                            onLocationSelect={handleLocationSelect}
                            height="300px"
                            allowLocationSelection={true}
                            restaurantLocation={{ lat: 21.0071508, lng: 75.5636067 }} // Default center
                            restaurantName="New Regal Palace"
                            showRestaurantMarker={true}
                            initialLocation={initialAddress?.coordinates}
                            deliveryRadius={5} // 5km radius
                        />
                        {!formData.fullAddress && (
                            <Box sx={{
                                position: 'absolute',
                                bottom: 16,
                                left: '50%',
                                transform: 'translateX(-50%)',
                                bgcolor: 'rgba(0,0,0,0.7)',
                                color: '#fff',
                                px: 2,
                                py: 1,
                                borderRadius: 4,
                                fontSize: 12,
                                pointerEvents: 'none'
                            }}>
                                Tap on map to select location
                            </Box>
                        )}
                    </Box>

                    {/* Form Section */}
                    <Box sx={{ p: 3, bgcolor: '#fff', flex: 1 }}>
                        <Grid container spacing={2}>
                            <Grid item xs={12}>
                                <TextField
                                    fullWidth
                                    label="Address Label"
                                    value={formData.addressName}
                                    onChange={(e) => handleInputChange('addressName', e.target.value)}
                                    placeholder="e.g. Home, Office, Girlfriend's House"
                                    variant="outlined"
                                    error={!!errors.addressName}
                                    helperText={errors.addressName}
                                    sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
                                />
                            </Grid>
                            <Grid item xs={12}>
                                <TextField
                                    fullWidth
                                    label="Full Address"
                                    value={formData.fullAddress}
                                    onChange={(e) => handleInputChange('fullAddress', e.target.value)}
                                    multiline
                                    rows={2}
                                    variant="outlined"
                                    error={!!errors.fullAddress}
                                    helperText={errors.fullAddress || "Auto-filled from map, but you can edit it"}
                                    sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
                                />
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <TextField
                                    fullWidth
                                    label="Street / Area"
                                    value={formData.street}
                                    onChange={(e) => handleInputChange('street', e.target.value)}
                                    variant="outlined"
                                    error={!!errors.street}
                                    helperText={errors.street}
                                    sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
                                />
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <TextField
                                    fullWidth
                                    label="City"
                                    value={formData.city}
                                    onChange={(e) => handleInputChange('city', e.target.value)}
                                    variant="outlined"
                                    error={!!errors.city}
                                    helperText={errors.city}
                                    sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
                                />
                            </Grid>
                            <Grid item xs={12}>
                                <TextField
                                    fullWidth
                                    label="State"
                                    value={formData.state}
                                    onChange={(e) => handleInputChange('state', e.target.value)}
                                    variant="outlined"
                                    error={!!errors.state}
                                    helperText={errors.state}
                                    sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
                                />
                            </Grid>
                            {/* Zip Code hidden from UI but handled in state */}

                            <Grid item xs={12}>
                                <FormControlLabel
                                    control={
                                        <Checkbox
                                            checked={formData.isDefault}
                                            onChange={(e) => handleInputChange('isDefault', e.target.checked)}
                                            color="primary"
                                        />
                                    }
                                    label="Set as default address"
                                    sx={{ mt: 1 }}
                                />
                            </Grid>
                        </Grid>
                    </Box>

                    {/* Footer Actions */}
                    <Box sx={{
                        p: 2,
                        borderTop: '1px solid #eee',
                        bgcolor: '#fff',
                        display: 'flex',
                        justifyContent: 'flex-end',
                        gap: 2,
                        position: 'sticky',
                        bottom: 0
                    }}>
                        <Button
                            onClick={onClose}
                            variant="outlined"
                            sx={{ borderRadius: 2, px: 3 }}
                        >
                            Cancel
                        </Button>
                        <Button
                            onClick={handleSubmit}
                            variant="contained"
                            disabled={loading}
                            sx={{ borderRadius: 2, px: 4, fontWeight: 700 }}
                        >
                            {loading ? <CircularProgress size={24} /> : 'Save Address'}
                        </Button>
                    </Box>
                </Box>
            </Dialog>

            <Snackbar
                open={snackbar.open}
                autoHideDuration={4000}
                onClose={handleCloseSnackbar}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
            >
                <Alert onClose={handleCloseSnackbar} severity={snackbar.severity} sx={{ width: '100%' }}>
                    {snackbar.message}
                </Alert>
            </Snackbar>
        </>
    );
};

export default AddAddressDialog;
