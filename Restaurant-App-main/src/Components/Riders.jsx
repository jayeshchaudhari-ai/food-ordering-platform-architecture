import React, { useState, useEffect } from 'react';
import api from '../utils/axiosConfig';
import { toast } from 'react-toastify';
import {
    Box,
    Typography,
    Paper,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Button,
    Tabs,
    Tab,
    Avatar,
    Chip,
    CircularProgress,
    IconButton,
    Tooltip,
    Stack
} from '@mui/material';
import {
    Person as PersonIcon,
    Phone as PhoneIcon,
    TwoWheeler as BikeIcon,
    CheckCircle as CheckIcon,
    Block as BlockIcon,
    LockOpen as UnlockIcon,
    Star as StarIcon,
    Email as EmailIcon,
    FiberManualRecord as StatusIcon
} from '@mui/icons-material';
import { io } from 'socket.io-client';
import { API_BASE_URL } from '../config';

const Riders = () => {
    const [riders, setRiders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [tabValue, setTabValue] = useState(0); // 0: Active, 1: Pending, 2: Blocked

    const fetchRiders = async () => {
        try {
            const response = await api.get('/admin/riders');
            if (response.data.success) {
                setRiders(response.data.riders);
            }
        } catch (error) {
            console.error('Error fetching riders:', error);
            toast.error(`Failed to fetch riders: ${error.response?.data?.message || error.message}`);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchRiders();

        // Connect to socket
        const socket = io(API_BASE_URL);

        socket.on('connect', () => {
            console.log('Connected to socket server');
            socket.emit('join-admin');
        });

        // Listen for rider status updates
        socket.on('rider-status-updated', ({ riderId, status, location }) => {
            setRiders(prevRiders => prevRiders.map(rider => {
                if (rider._id === riderId) {
                    return {
                        ...rider,
                        riderStatus: status,
                        isAvailable: status === 'online',
                        currentLocation: location ? { coordinates: [location.longitude, location.latitude] } : rider.currentLocation
                    };
                }
                return rider;
            }));
        });

        return () => {
            socket.disconnect();
        };
    }, []);

    const handleStatusUpdate = async (riderId, updates) => {
        try {
            const response = await api.put(`/admin/riders/${riderId}/status`, updates);

            if (response.data.success) {
                toast.success('Rider status updated');
                fetchRiders(); // Refresh list
            }
        } catch (error) {
            console.error('Error updating rider:', error);
            toast.error('Failed to update rider status');
        }
    };

    const handleTabChange = (event, newValue) => {
        setTabValue(newValue);
    };

    const getFilteredRiders = () => {
        return riders.filter(rider => {
            if (tabValue === 2) return rider.isBlocked; // Blocked
            if (tabValue === 1) return !rider.documentsVerified && !rider.isBlocked; // Pending
            if (tabValue === 0) return rider.documentsVerified && !rider.isBlocked; // Active
            return false;
        });
    };

    const filteredRiders = getFilteredRiders();

    return (
        <Box sx={{ p: 3 }}>
            <Typography variant="h4" gutterBottom sx={{ fontWeight: 'bold', color: '#1a237e', mt:0 }}>
                Rider Management
            </Typography>

            <Paper sx={{ width: '100%', mb: 2, borderRadius: 2, overflow: 'hidden' }}>
                <Tabs
                    value={tabValue}
                    onChange={handleTabChange}
                    indicatorColor="primary"
                    textColor="primary"
                    variant="fullWidth"
                    sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: '#f5f5f5' }}
                >
                    <Tab label="Active Riders" icon={<BikeIcon />} iconPosition="start" />
                    <Tab label="Pending Approval" icon={<CheckIcon />} iconPosition="start" />
                    <Tab label="Blocked" icon={<BlockIcon />} iconPosition="start" />
                </Tabs>

                {loading ? (
                    <Box sx={{ display: 'flex', justifyContent: 'center', p: 5 }}>
                        <CircularProgress />
                    </Box>
                ) : (
                    <TableContainer>
                        <Table sx={{ minWidth: 650 }} aria-label="riders table">
                            <TableHead sx={{ bgcolor: '#e3f2fd' }}>
                                <TableRow>
                                    <TableCell sx={{ fontWeight: 'bold' }}>Rider</TableCell>
                                    <TableCell sx={{ fontWeight: 'bold' }}>Contact</TableCell>
                                    <TableCell sx={{ fontWeight: 'bold' }}>Vehicle</TableCell>
                                    <TableCell sx={{ fontWeight: 'bold' }}>Status</TableCell>
                                    <TableCell sx={{ fontWeight: 'bold' }}>Stats</TableCell>
                                    <TableCell sx={{ fontWeight: 'bold' }}>Actions</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {filteredRiders.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={5} align="center" sx={{ py: 5 }}>
                                            <Typography variant="body1" color="text.secondary">
                                                No riders found in this category.
                                            </Typography>
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    filteredRiders.map((rider) => (
                                        <TableRow
                                            key={rider._id}
                                            sx={{ '&:last-child td, &:last-child th': { border: 0 }, '&:hover': { bgcolor: '#f9f9f9' } }}
                                        >
                                            <TableCell component="th" scope="row">
                                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                                                    <Avatar sx={{ bgcolor: '#1976d2' }}>
                                                        <PersonIcon />
                                                    </Avatar>
                                                    <Box>
                                                        <Typography variant="subtitle2" sx={{ fontWeight: 'bold' }}>
                                                            {rider.name}
                                                        </Typography>
                                                        <Typography variant="caption" color="text.secondary">
                                                            ID: {rider._id.slice(-6).toUpperCase()}
                                                        </Typography>
                                                    </Box>
                                                </Box>
                                            </TableCell>
                                            <TableCell>
                                                <Stack spacing={0.5}>
                                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                        <PhoneIcon fontSize="small" color="action" />
                                                        <Typography variant="body2">{rider.phone}</Typography>
                                                    </Box>
                                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                        <EmailIcon fontSize="small" color="action" />
                                                        <Typography variant="body2">{rider.email}</Typography>
                                                    </Box>
                                                </Stack>
                                            </TableCell>
                                            <TableCell>
                                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                    <BikeIcon fontSize="small" color="action" />
                                                    <Typography variant="body2">{rider.vehicleNumber || 'N/A'}</Typography>
                                                </Box>
                                            </TableCell>
                                            <TableCell>
                                                <Chip
                                                    icon={<StatusIcon sx={{ fontSize: 12 }} />}
                                                    label={rider.riderStatus ? rider.riderStatus.toUpperCase() : 'OFFLINE'}
                                                    color={
                                                        rider.riderStatus === 'online' ? 'success' :
                                                            rider.riderStatus === 'busy' ? 'warning' : 'default'
                                                    }
                                                    variant={rider.riderStatus === 'online' ? 'filled' : 'outlined'}
                                                    size="small"
                                                    sx={{ fontWeight: 'bold', minWidth: 80 }}
                                                />
                                            </TableCell>
                                            <TableCell>
                                                <Stack spacing={0.5}>
                                                    <Chip
                                                        size="small"
                                                        label={`${rider.totalDeliveries || 0} Orders`}
                                                        color="primary"
                                                        variant="outlined"
                                                    />
                                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                                        <StarIcon fontSize="small" sx={{ color: '#ffb400' }} />
                                                        <Typography variant="body2" fontWeight="bold">
                                                            {rider.rating || 5.0}
                                                        </Typography>
                                                    </Box>
                                                </Stack>
                                            </TableCell>
                                            <TableCell>
                                                <Stack direction="row" spacing={1}>
                                                    {tabValue === 1 && (
                                                        <Button
                                                            variant="contained"
                                                            color="success"
                                                            size="small"
                                                            startIcon={<CheckIcon />}
                                                            onClick={() => handleStatusUpdate(rider._id, { documentsVerified: true })}
                                                        >
                                                            Approve
                                                        </Button>
                                                    )}

                                                    {tabValue === 0 && (
                                                        <Button
                                                            variant="outlined"
                                                            color="error"
                                                            size="small"
                                                            startIcon={<BlockIcon />}
                                                            onClick={() => handleStatusUpdate(rider._id, { isBlocked: true })}
                                                        >
                                                            Block
                                                        </Button>
                                                    )}

                                                    {tabValue === 2 && (
                                                        <Button
                                                            variant="contained"
                                                            color="primary"
                                                            size="small"
                                                            startIcon={<UnlockIcon />}
                                                            onClick={() => handleStatusUpdate(rider._id, { isBlocked: false })}
                                                        >
                                                            Unblock
                                                        </Button>
                                                    )}
                                                </Stack>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </TableContainer>
                )}
            </Paper>
        </Box>
    );
};

export default Riders;
