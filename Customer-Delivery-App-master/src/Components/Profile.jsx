import React, { useState } from 'react';
import {
    Box,
    Container,
    Typography,
    Paper,
    Avatar,
    Grid,
    Button,
    Divider,
    List,
    ListItem,
    ListItemIcon,
    ListItemText,
    ListItemButton,
    Tab,
    Tabs,
    useTheme,
    useMediaQuery,
    IconButton,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    TextField,
    CircularProgress,
    Alert
} from '@mui/material';
import {
    Person as PersonIcon,
    ShoppingBag as OrderIcon,
    LocationOn as LocationIcon,
    Logout as LogoutIcon,
    Star as StarIcon,
    ChevronRight as ChevronRightIcon,
    Edit as EditIcon,
    Close as CloseIcon
} from '@mui/icons-material';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { logout, login } from '../ReduxWork/UserSlice';
import AddressManagement from './AddressManagement';
import api from '../utils/axiosConfig';
import { API_BASE_URL } from '../config';

const Profile = () => {
    const { userData } = useSelector(state => state.user);
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('md'));
    const [activeTab, setActiveTab] = useState(0);

    const [editDialogOpen, setEditDialogOpen] = useState(false);
    const [formData, setFormData] = useState({
        CustomerName: ''
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const handleLogout = () => {
        if (window.confirm("Are you sure you want to logout?")) {
            dispatch(logout());
            navigate('/login');
        }
    };

    const handleOpenEdit = () => {
        setFormData({
            CustomerName: userData?.CustomerName || userData?.userName || ''
        });
        setEditDialogOpen(true);
        setError(null);
    };

    const handleEditSubmit = async () => {
        if (!formData.CustomerName) {
            setError('Please enter your name');
            return;
        }

        try {
            setLoading(true);
            setError(null);
            
            const response = await api.put(`${API_BASE_URL}/update-profile/${userData._id}`, {
                CustomerName: formData.CustomerName
            });

            if (response.data.success) {
                const updatedUser = response.data.userData;
                // Update Redux
                dispatch(login(updatedUser));
                // Update LocalStorage
                localStorage.setItem('userData', JSON.stringify(updatedUser));
                setEditDialogOpen(false);
            }
        } catch (err) {
            console.error('Error updating profile:', err);
            setError(err.response?.data?.message || 'Failed to update profile');
        } finally {
            setLoading(false);
        }
    };

    const menuItems = [
        { label: 'My Orders', icon: <OrderIcon />, action: () => navigate('/Orders') },
        { label: 'My Reviews', icon: <StarIcon />, action: () => navigate('/MyReviews') },
    ];

    const displayName = userData?.CustomerName || userData?.userName || 'User Name';
    const displayPhone = userData?.CustomerMob || userData?.phone || '';

    return (
        <Box sx={{ minHeight: '100vh', bgcolor: '#f5f7fa', pb: 8 }}>
            <Container maxWidth="lg" sx={{ pt: 4 }}>
                <Grid container spacing={3}>
                    {/* Sidebar (User Info & Menu) */}
                    <Grid item xs={12} md={4} lg={3}>
                        <Paper elevation={0} sx={{ p: 3, borderRadius: 4, mb: 3, textAlign: 'center', position: 'relative' }}>
                            <IconButton 
                                onClick={handleOpenEdit}
                                sx={{ position: 'absolute', top: 8, right: 8, bgcolor: 'rgba(25, 118, 210, 0.08)', color: 'primary.main', '&:hover': { bgcolor: 'rgba(25, 118, 210, 0.15)' } }}
                            >
                                <EditIcon fontSize="small" />
                            </IconButton>

                            <Avatar
                                sx={{
                                    width: 100,
                                    height: 100,
                                    mx: 'auto',
                                    mb: 2,
                                    bgcolor: theme.palette.primary.main,
                                    fontSize: '2.5rem'
                                }}
                            >
                                {displayName.charAt(0).toUpperCase()}
                            </Avatar>
                            <Typography variant="h6" sx={{ fontWeight: 700 }}>
                                {displayName}
                            </Typography>
                            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                                {displayPhone}
                            </Typography>

                            <Button
                                variant="outlined"
                                color="error"
                                fullWidth
                                startIcon={<LogoutIcon />}
                                onClick={handleLogout}
                                sx={{ borderRadius: 2 }}
                            >
                                Logout
                            </Button>
                        </Paper>

                        <Paper elevation={0} sx={{ borderRadius: 4, overflow: 'hidden' }}>
                            <List disablePadding>
                                {menuItems.map((item, index) => (
                                    <React.Fragment key={index}>
                                        <ListItemButton onClick={item.action} sx={{ py: 2 }}>
                                            <ListItemIcon sx={{ color: 'primary.main' }}>
                                                {item.icon}
                                            </ListItemIcon>
                                            <ListItemText primary={item.label} primaryTypographyProps={{ fontWeight: 500 }} />
                                            <ChevronRightIcon color="action" />
                                        </ListItemButton>
                                        {index < menuItems.length - 1 && <Divider />}
                                    </React.Fragment>
                                ))}
                            </List>
                        </Paper>
                    </Grid>

                    {/* Main Content Area */}
                    <Grid item xs={12} md={8} lg={9}>
                        <Paper elevation={0} sx={{ borderRadius: 4, overflow: 'hidden', minHeight: '500px' }}>
                            <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
                                <Tabs
                                    value={activeTab}
                                    onChange={(e, v) => setActiveTab(v)}
                                    variant={isMobile ? "fullWidth" : "standard"}
                                    sx={{ px: 2 }}
                                >
                                    <Tab label="Addresses" icon={<LocationIcon />} iconPosition="start" />
                                </Tabs>
                            </Box>

                            {/* Tab Panels */}
                            <Box sx={{ p: 0 }}>
                                {activeTab === 0 && (
                                    <AddressManagement />
                                )}
                            </Box>
                        </Paper>
                    </Grid>
                </Grid>
            </Container>

            {/* Edit Profile Dialog */}
            <Dialog open={editDialogOpen} onClose={() => setEditDialogOpen(false)} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
                <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography variant="h6" fontWeight={700}>Edit Profile</Typography>
                    <IconButton onClick={() => setEditDialogOpen(false)} size="small"><CloseIcon /></IconButton>
                </DialogTitle>
                <DialogContent dividers>
                    {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
                    
                    <TextField
                        fullWidth
                        label="Full Name"
                        variant="outlined"
                        margin="normal"
                        value={formData.CustomerName}
                        onChange={(e) => setFormData({ ...formData, CustomerName: e.target.value })}
                        sx={{ mb: 2 }}
                    />

                    <TextField
                        fullWidth
                        label="Phone Number"
                        variant="outlined"
                        margin="normal"
                        value={displayPhone}
                        disabled
                        helperText="Phone number cannot be changed"
                        sx={{ mb: 1 }}
                    />
                </DialogContent>
                <DialogActions sx={{ p: 2 }}>
                    <Button onClick={() => setEditDialogOpen(false)} color="inherit" sx={{ fontWeight: 600 }}>Cancel</Button>
                    <Button 
                        onClick={handleEditSubmit} 
                        variant="contained" 
                        color="primary"
                        disabled={loading}
                        sx={{ borderRadius: 2, px: 3, fontWeight: 600 }}
                    >
                        {loading ? <CircularProgress size={24} color="inherit" /> : 'Save Changes'}
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
};

export default Profile;
