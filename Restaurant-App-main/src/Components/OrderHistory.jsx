import api from '../utils/axiosConfig';
import React, { useEffect, useState } from 'react';
import {
  Box, Typography, Paper, Card, CardContent, Grid, Chip, Button, IconButton, 
  Tooltip, Dialog, DialogTitle, DialogContent, DialogActions, List, ListItem, 
  ListItemText, ListItemAvatar, Avatar, Divider, Stack, FormControl, InputLabel, 
  Select, MenuItem, TextField, Alert, CircularProgress, Table, TableBody, 
  TableCell, TableContainer, TableHead, TableRow, Fab
} from '@mui/material';
import {
  History as HistoryIcon, FilterList as FilterIcon, ViewList as ViewListIcon,
  ViewModule as ViewModuleIcon, Print as PrintIcon, Download as DownloadIcon,
  Refresh as RefreshIcon, Search as SearchIcon, Person as PersonIcon,
  LocationOn as LocationIcon, Phone as PhoneIcon, Email as EmailIcon,
  Receipt as ReceiptIcon, LocalShipping as DeliveryIcon, CheckCircle as CompletedIcon,
  Cancel as CancelledIcon, Schedule as PendingIcon, TrendingUp as TrendingIcon,
  AttachMoney as MoneyIcon, Restaurant as RestaurantIcon
} from '@mui/icons-material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import axios from 'axios';
import { API_BASE_URL } from '../config';

const OrderHistory = () => {
  const [orders, setOrders] = useState([]);
  const [filteredOrders, setFilteredOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [orderDialogOpen, setOrderDialogOpen] = useState(false);
  const [viewMode, setViewMode] = useState('grid');
  const [filterType, setFilterType] = useState('today');
  const [customDateRange, setCustomDateRange] = useState({ start: null, end: null });
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [stats, setStats] = useState({
    totalOrders: 0, totalRevenue: 0, averageOrderValue: 0,
    completedOrders: 0, pendingOrders: 0, cancelledOrders: 0
  });

  // Helper functions
  const getOrderAmount = (order) => {
    return order.totalAmount || order.orderAmount || order.OrderAmount || 0;
  };

  const getOrderDate = (order) => {
    return order.orderDate || order.OrderDate || order.createdAt || new Date();
  };

  const getOrderStatus = (order) => {
    return (order.OrderStatus || 'placed').toLowerCase();
  };

  const getStatusColor = (status) => {
    const colors = {
      placed: '#ff9800', preparing: '#2196f3', ready: '#4caf50',
      dispatch: '#9c27b0', delivered: '#2e7d32', cancelled: '#d32f2f'
    };
    return colors[status] || '#757575';
  };

  // New: Get total quantity of items in the order
  const getOrderQuantity = (order) => {
    if (!order.orderItems || !Array.isArray(order.orderItems)) return 0;
    return order.orderItems.reduce((sum, item) => sum + (item.quantity || item.qty || 0), 0);
  };

  // New: Get rider details if present
  const getRiderDetails = (order) => {
    // Example: order.rider or order.riderDetails
    return order.rider || order.riderDetails || null;
  };

  // New: Get review/rating if present
  const getOrderReview = (order) => {
    // Example: order.review or order.rating or order.feedback
    return order.review || order.rating || order.feedback || null;
  };

  // Fetch orders
  const fetchOrders = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get(`${API_BASE_URL}/orders`);
      const ordersData = Array.isArray(response.data) ? response.data : [];
      setOrders(ordersData);
      applyFilters(ordersData);
    } catch (err) {
      console.error('Error fetching orders:', err);
      setError(err.message || 'Error fetching orders');
    } finally {
      setLoading(false);
    }
  };

  // Apply filters
  const applyFilters = (ordersData = orders) => {
    let filtered = [...ordersData];
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
    const monthAgo = new Date(today.getFullYear(), today.getMonth() - 1, today.getDate());

    switch (filterType) {
      case 'today':
        filtered = filtered.filter(order => new Date(getOrderDate(order)) >= today);
        break;
      case 'weekly':
        filtered = filtered.filter(order => new Date(getOrderDate(order)) >= weekAgo);
        break;
      case 'monthly':
        filtered = filtered.filter(order => new Date(getOrderDate(order)) >= monthAgo);
        break;
      case 'custom':
        if (customDateRange.start || customDateRange.end) {
          filtered = filtered.filter(order => {
            const orderDate = new Date(getOrderDate(order));
            const startDate = customDateRange.start ? new Date(customDateRange.start) : null;
            const endDate = customDateRange.end ? new Date(customDateRange.end) : null;
            if (startDate && endDate) return orderDate >= startDate && orderDate <= endDate;
            if (startDate) return orderDate >= startDate;
            if (endDate) return orderDate <= endDate;
            return true;
          });
        }
        break;
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter(order => getOrderStatus(order) === statusFilter);
    }

    if (searchTerm) {
      filtered = filtered.filter(order => {
        const customerName = order.customerId?.CustomerName || '';
        const orderId = order._id || '';
        const phone = order.customerId?.CustomerPhone || '';
        return customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
               orderId.toLowerCase().includes(searchTerm.toLowerCase()) ||
               phone.includes(searchTerm);
      });
    }

    setFilteredOrders(filtered);
    calculateStats(filtered);
  };

  // Calculate statistics
  const calculateStats = (ordersData) => {
    const totalOrders = ordersData.length;
    const totalRevenue = ordersData.reduce((sum, order) => sum + getOrderAmount(order), 0);
    const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;
    const completedOrders = ordersData.filter(order => getOrderStatus(order) === 'delivered').length;
    const pendingOrders = ordersData.filter(order => 
      ['placed', 'preparing', 'ready', 'dispatch'].includes(getOrderStatus(order))
    ).length;
    const cancelledOrders = ordersData.filter(order => getOrderStatus(order) === 'cancelled').length;

    setStats({ totalOrders, totalRevenue, averageOrderValue, completedOrders, pendingOrders, cancelledOrders });
  };

  // Handle filter changes
  const handleFilterChange = (newFilterType) => {
    setFilterType(newFilterType);
    if (newFilterType !== 'custom') setCustomDateRange({ start: null, end: null });
  };

  // Handle order selection
  const handleOrderClick = (order) => {
    console.log('Order clicked:', order);
    setSelectedOrder(order);
    setOrderDialogOpen(true);
  };

  // Print order
  const handlePrintOrder = (order) => {
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <html><head><title>Order Receipt - ${order._id}</title>
      <style>body{font-family:Arial,sans-serif;margin:20px}
      .header{text-align:center;border-bottom:2px solid #333;padding-bottom:10px;margin-bottom:20px}
      .order-info{margin-bottom:20px}
      .items{margin-bottom:20px}
      .total{border-top:1px solid #333;padding-top:10px;font-weight:bold}
      table{width:100%;border-collapse:collapse}
      th,td{padding:8px;text-align:left;border-bottom:1px solid #ddd}</style></head>
      <body><div class="header"><h1>Order Receipt</h1><p>Order ID: ${order._id}</p>
      <p>Date: ${new Date(getOrderDate(order)).toLocaleString()}</p></div>
      <div class="order-info"><h3>Customer Information</h3>
      <p><strong>Name:</strong> ${order.customerId?.CustomerName || 'N/A'}</p>
      <p><strong>Phone:</strong> ${order.customerId?.CustomerPhone || 'N/A'}</p>
      <p><strong>Address:</strong> ${order.deliveryAddress || 'N/A'}</p></div>
      <div class="items"><h3>Order Items</h3><table><thead><tr>
      <th>Item</th><th>Quantity</th><th>Price</th><th>Total</th></tr></thead><tbody>
      ${order.orderItems?.map(item => `<tr><td>${item.dishId?.DishName || 'Unknown'}</td>
      <td>${item.quantity || item.qty || 0}</td><td>₹${item.price || item.dishId?.DishPrice || 0}</td>
      <td>₹${(item.quantity || item.qty || 0) * (item.price || item.dishId?.DishPrice || 0)}</td></tr>`).join('') || ''}
      </tbody></table></div><div class="total">
      <h3>Total Amount: ₹${getOrderAmount(order)}</h3>
      <p><strong>Status:</strong> ${getOrderStatus(order).toUpperCase()}</p></div></body></html>
    `);
    printWindow.document.close();
    printWindow.print();
  };

  // Close dialog
  const handleCloseDialog = () => {
    setOrderDialogOpen(false);
    setSelectedOrder(null);
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [filterType, customDateRange, statusFilter, searchTerm]);

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="80vh">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ display: "flex", flexDirection: "column", minHeight: '100vh', bgcolor: '#f7fafd',mt:6 }}>
      <Box component="main" sx={{ flexGrow: 1, p: { xs: 1, sm: 2, md: 4, lg: 6 }, maxWidth: { xs: '100%', md: 1400 }, mx: 'auto', width: '100%' }}>
        
        {/* Header */}
        <Box sx={{ mb: 4 }}>
          <Typography variant="h3" color="primary" sx={{ fontWeight: 900, letterSpacing: 1, fontSize: { xs: 26, sm: 32, md: 38 }, mb: 2 }}>
            Order History
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
            Track and manage all your orders with detailed analytics and filtering options
          </Typography>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError('')}>
            {error}
          </Alert>
        )}

        {/* Statistics Cards */}
        <Grid container spacing={3} sx={{ mb: 4 }}>
          {[
            { title: 'Total Orders', value: stats.totalOrders, icon: <HistoryIcon />, color: 'primary.main' },
            { title: 'Total Revenue', value: `₹${Number(stats.totalRevenue).toFixed(2)}`, icon: <MoneyIcon />, color: 'success.main' },
            { title: 'Avg Order Value', value: `₹${Number(stats.averageOrderValue).toFixed(2)}`, icon: <TrendingIcon />, color: 'info.main' },
            { title: 'Completed Orders', value: stats.completedOrders, icon: <CompletedIcon />, color: 'success.main' },
            { title: 'Pending Orders', value: stats.pendingOrders, icon: <PendingIcon />, color: 'warning.main' },
            { title: 'Cancelled Orders', value: stats.cancelledOrders, icon: <CancelledIcon />, color: 'error.main' }
          ].map((stat, index) => (
            <Grid item xs={12} sm={6} md={4} lg={2} key={index}>
              <Card sx={{ p: 2, textAlign: 'center', transition: 'transform 0.2s', '&:hover': { transform: 'translateY(-2px)' } }}>
                <Box sx={{ color: stat.color, mb: 1 }}>{stat.icon}</Box>
                <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>{stat.value}</Typography>
                <Typography variant="body2" color="text.secondary">{stat.title}</Typography>
              </Card>
            </Grid>
          ))}
        </Grid>

        {/* Filters */}
        <Paper sx={{ p: 3, mb: 4, borderRadius: 3, boxShadow: 3 }}>
          <Typography variant="h6" sx={{ mb: 3, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1 }}>
            <FilterIcon /> Filters & Search
          </Typography>
          
          <Grid container spacing={3} alignItems="center">
            <Grid item xs={12} md={3}>
              <FormControl fullWidth size="small">
                <InputLabel>Time Period</InputLabel>
                <Select value={filterType} onChange={(e) => handleFilterChange(e.target.value)} label="Time Period">
                  <MenuItem value="today">Today</MenuItem>
                  <MenuItem value="weekly">This Week</MenuItem>
                  <MenuItem value="monthly">This Month</MenuItem>
                  <MenuItem value="custom">Custom Range</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            {filterType === 'custom' && (
              <Grid item xs={12} md={4}>
                <LocalizationProvider dateAdapter={AdapterDateFns}>
                  <Stack direction="row" spacing={2}>
                    <DatePicker
                      label="Start Date"
                      value={customDateRange.start}
                      onChange={(date) => setCustomDateRange(prev => ({ ...prev, start: date }))}
                      slotProps={{ textField: { size: 'small', fullWidth: true } }}
                      maxDate={customDateRange.end || undefined}
                    />
                    <DatePicker
                      label="End Date"
                      value={customDateRange.end}
                      onChange={(date) => setCustomDateRange(prev => ({ ...prev, end: date }))}
                      slotProps={{ textField: { size: 'small', fullWidth: true } }}
                      minDate={customDateRange.start || undefined}
                    />
                  </Stack>
                </LocalizationProvider>
              </Grid>
            )}

            <Grid item xs={12} md={2}>
              <FormControl fullWidth size="small">
                <InputLabel>Status</InputLabel>
                <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} label="Status">
                  <MenuItem value="all">All Status</MenuItem>
                  <MenuItem value="placed">Placed</MenuItem>
                  <MenuItem value="preparing">Preparing</MenuItem>
                  <MenuItem value="ready">Ready</MenuItem>
                  <MenuItem value="dispatch">Dispatch</MenuItem>
                  <MenuItem value="delivered">Delivered</MenuItem>
                  <MenuItem value="cancelled">Cancelled</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12} md={3}>
              <TextField
                fullWidth size="small"
                placeholder="Search by customer name, order ID, or phone"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                InputProps={{ startAdornment: <SearchIcon sx={{ mr: 1, color: 'text.secondary' }} /> }}
              />
            </Grid>

            <Grid item xs={12} md={2}>
              <Stack direction="row" spacing={1}>
                <Tooltip title="Grid View">
                  <IconButton onClick={() => setViewMode('grid')} color={viewMode === 'grid' ? 'primary' : 'default'}>
                    <ViewModuleIcon />
                  </IconButton>
                </Tooltip>
                <Tooltip title="List View">
                  <IconButton onClick={() => setViewMode('list')} color={viewMode === 'list' ? 'primary' : 'default'}>
                    <ViewListIcon />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Refresh">
                  <IconButton onClick={fetchOrders} color="primary">
                    <RefreshIcon />
                  </IconButton>
                </Tooltip>
              </Stack>
            </Grid>
          </Grid>
        </Paper>

        {/* Orders Display */}
        {filteredOrders.length === 0 ? (
          <Paper sx={{ p: 4, textAlign: 'center', borderRadius: 3 }}>
            <Typography variant="h6" color="text.secondary" sx={{ mb: 2 }}>No orders found</Typography>
            <Typography variant="body2" color="text.secondary">Try adjusting your filters or search criteria</Typography>
          </Paper>
        ) : (
          <>
            {/* Results Count */}
            <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="body1" color="text.secondary">
                Showing {filteredOrders.length} orders
              </Typography>
              <Stack direction="row" spacing={2}>
                <Button
                  variant="outlined"
                  startIcon={<DownloadIcon />}
                  onClick={() => alert('Export functionality coming soon!')}
                >
                  Export Data
                </Button>
                <Button
                  variant="contained"
                  color="primary"
                  onClick={() => {
                    if (filteredOrders.length > 0) {
                      handleOrderClick(filteredOrders[0]);
                    } else {
                      alert('No orders to view');
                    }
                  }}
                >
                  Test View Details
                </Button>
              </Stack>
            </Box>

            {/* Grid View */}
            {viewMode === 'grid' && (
              <Grid container spacing={3}>
                {filteredOrders.map((order) => (
                  <Grid item xs={12} sm={6} md={4} lg={3} key={order._id}>
                    <Card 
                      sx={{ 
                        height: '100%', 
                        cursor: 'pointer',
                        transition: 'all 0.3s',
                        '&:hover': { 
                          transform: 'translateY(-4px)',
                          boxShadow: 6
                        }
                      }}
                      onClick={() => handleOrderClick(order)}
                    >
                      <CardContent>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                          <Typography variant="h6" sx={{ fontWeight: 700, color: 'primary.main' }}>
                            #{order._id.slice(-6)}
                          </Typography>
                          <Chip
                            label={getOrderStatus(order)}
                            size="small"
                            sx={{
                              bgcolor: getStatusColor(getOrderStatus(order)),
                              color: 'white',
                              textTransform: 'capitalize'
                            }}
                          />
                        </Box>

                        <Box sx={{ mb: 2 }}>
                          <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>Customer</Typography>
                          <Typography variant="body1" sx={{ fontWeight: 600 }}>
                            {order.customerId?.CustomerName || 'Unknown'}
                          </Typography>
                        </Box>

                        <Box sx={{ mb: 2 }}>
                          <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>Items</Typography>
                          <Typography variant="body1">{order.orderItems?.length || 0} items</Typography>
                        </Box>

                        <Box sx={{ mb: 2 }}>
                          <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>Amount</Typography>
                          <Typography variant="h6" sx={{ fontWeight: 700, color: 'success.main' }}>
                            ₹{Number(getOrderAmount(order)).toFixed(2)}
                          </Typography>
                        </Box>

                        <Typography variant="caption" color="text.secondary">
                          {new Date(getOrderDate(order)).toLocaleString()}
                        </Typography>
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            )}

            {/* List View */}
            {viewMode === 'list' && (
              <TableContainer component={Paper} sx={{ borderRadius: 3, boxShadow: 3 }}>
                <Table>
                  <TableHead>
                    <TableRow sx={{ bgcolor: 'primary.main' }}>
                      <TableCell sx={{ color: 'white', fontWeight: 700 }}>Order ID</TableCell>
                      <TableCell sx={{ color: 'white', fontWeight: 700 }}>Customer</TableCell>
                      <TableCell sx={{ color: 'white', fontWeight: 700 }}>Items</TableCell>
                      <TableCell sx={{ color: 'white', fontWeight: 700 }}>Amount</TableCell>
                      <TableCell sx={{ color: 'white', fontWeight: 700 }}>Status</TableCell>
                      <TableCell sx={{ color: 'white', fontWeight: 700 }}>Date</TableCell>
                      <TableCell sx={{ color: 'white', fontWeight: 700 }}>Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {filteredOrders.map((order) => (
                      <TableRow key={order._id} hover>
                        <TableCell sx={{ fontWeight: 600, color: 'primary.main' }}>#{order._id.slice(-6)}</TableCell>
                        <TableCell>
                          <Box>
                            <Typography variant="body2" sx={{ fontWeight: 600 }}>{order.customerId?.CustomerName || 'Unknown'}</Typography>
                            <Typography variant="caption" color="text.secondary">{order.customerId?.CustomerPhone || 'N/A'}</Typography>
                          </Box>
                        </TableCell>
                        <TableCell>{order.orderItems?.length || 0} items</TableCell>
                        <TableCell sx={{ fontWeight: 700, color: 'success.main' }}>₹{Number(getOrderAmount(order)).toFixed(2)}</TableCell>
                        <TableCell>
                          <Chip label={getOrderStatus(order)} size="small" sx={{ bgcolor: getStatusColor(getOrderStatus(order)), color: 'white', textTransform: 'capitalize' }} />
                        </TableCell>
                        <TableCell>{new Date(getOrderDate(order)).toLocaleDateString()}</TableCell>
                        <TableCell>
                          <Stack direction="row" spacing={1}>
                            <Tooltip title="View Details">
                              <IconButton size="small" onClick={() => handleOrderClick(order)} color="primary">
                                <ViewListIcon />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Print Receipt">
                              <IconButton size="small" onClick={(e) => { e.stopPropagation(); handlePrintOrder(order); }} color="secondary">
                                <PrintIcon />
                              </IconButton>
                            </Tooltip>
                          </Stack>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </>
        )}

        {/* Order Details Dialog */}
        <Dialog 
          open={orderDialogOpen} 
          onClose={handleCloseDialog}
          maxWidth="md"
          fullWidth
        >
          {selectedOrder ? (
            <>
              <DialogTitle sx={{ bgcolor: 'primary.main', color: 'white' }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Typography variant="h6" sx={{ fontWeight: 700 }}>
                    Order Details - #{selectedOrder._id ? selectedOrder._id.slice(-6) : ''}
                  </Typography>
                  <Chip
                    label={getOrderStatus(selectedOrder)}
                    sx={{
                      bgcolor: getStatusColor(getOrderStatus(selectedOrder)),
                      color: 'white',
                      textTransform: 'capitalize'
                    }}
                  />
                </Box>
              </DialogTitle>
              <DialogContent sx={{ p: 3 }}>
                <Grid container spacing={3}>
                  {/* Customer Information */}
                  <Grid item xs={12} md={6}>
                    <Paper sx={{ p: 2, borderRadius: 2 }}>
                      <Typography variant="h6" sx={{ mb: 2, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1 }}>
                        <PersonIcon /> Customer Information
                      </Typography>
                      <List dense>
                        <ListItem>
                          <ListItemAvatar><Avatar sx={{ bgcolor: 'primary.main' }}><PersonIcon /></Avatar></ListItemAvatar>
                          <ListItemText primary="Name" secondary={selectedOrder.customerId?.CustomerName || 'N/A'} />
                        </ListItem>
                        <ListItem>
                          <ListItemAvatar><Avatar sx={{ bgcolor: 'success.main' }}><PhoneIcon /></Avatar></ListItemAvatar>
                          <ListItemText primary="Phone" secondary={selectedOrder.customerId?.CustomerPhone || 'N/A'} />
                        </ListItem>
                        <ListItem>
                          <ListItemAvatar><Avatar sx={{ bgcolor: 'warning.main' }}><EmailIcon /></Avatar></ListItemAvatar>
                          <ListItemText primary="Email" secondary={selectedOrder.customerId?.CustomerEmail || 'N/A'} />
                        </ListItem>
                        <ListItem>
                          <ListItemAvatar><Avatar sx={{ bgcolor: 'info.main' }}><LocationIcon /></Avatar></ListItemAvatar>
                          <ListItemText
                            primary="Delivery Address"
                            secondary={
                              selectedOrder.deliveryAddress && typeof selectedOrder.deliveryAddress === 'object'
                                ? (selectedOrder.deliveryAddress.fullAddress ||
                                    `${selectedOrder.deliveryAddress.street || ''}, ${selectedOrder.deliveryAddress.city || ''}, ${selectedOrder.deliveryAddress.state || ''} ${selectedOrder.deliveryAddress.zipCode || ''}`.trim())
                                : (selectedOrder.deliveryAddress || 'N/A')
                            }
                          />
                        </ListItem>
                      </List>
                    </Paper>
                  </Grid>

                  {/* Order Information */}
                  <Grid item xs={12} md={6}>
                    <Paper sx={{ p: 2, borderRadius: 2 }}>
                      <Typography variant="h6" sx={{ mb: 2, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1 }}>
                        <ReceiptIcon /> Order Information
                      </Typography>
                      <List dense>
                        <ListItem><ListItemText primary="Order ID" secondary={selectedOrder._id || 'N/A'} /></ListItem>
                        <ListItem><ListItemText primary="Order Date" secondary={selectedOrder ? new Date(getOrderDate(selectedOrder)).toLocaleString() : 'N/A'} /></ListItem>
                        <ListItem><ListItemText primary="Payment Method" secondary={selectedOrder.paymentMethod || 'N/A'} /></ListItem>
                        <ListItem>
                          <ListItemText
                            primary="Payment Status"
                            secondary={<Chip label={selectedOrder.paymentStatus || 'pending'} size="small" color={selectedOrder.paymentStatus === 'paid' ? 'success' : 'warning'} />}
                          />
                        </ListItem>
                        {/* New: Order Quantity */}
                        <ListItem>
                          <ListItemText primary="Order Quantity" secondary={getOrderQuantity(selectedOrder)} />
                        </ListItem>
                      </List>
                    </Paper>
                  </Grid>

                  {/* Rider Details (if available) */}
                  {getRiderDetails(selectedOrder) && (
                    <Grid item xs={12} md={6}>
                      <Paper sx={{ p: 2, borderRadius: 2 }}>
                        <Typography variant="h6" sx={{ mb: 2, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1 }}>
                          <DeliveryIcon /> Rider Details
                        </Typography>
                        <List dense>
                          <ListItem>
                            <ListItemAvatar><Avatar sx={{ bgcolor: 'primary.main' }}><PersonIcon /></Avatar></ListItemAvatar>
                            <ListItemText primary="Name" secondary={getRiderDetails(selectedOrder).name || getRiderDetails(selectedOrder).Name || 'N/A'} />
                          </ListItem>
                          <ListItem>
                            <ListItemAvatar><Avatar sx={{ bgcolor: 'success.main' }}><PhoneIcon /></Avatar></ListItemAvatar>
                            <ListItemText primary="Phone" secondary={getRiderDetails(selectedOrder).phone || getRiderDetails(selectedOrder).Phone || 'N/A'} />
                          </ListItem>
                          {/* Add more rider fields as needed */}
                        </List>
                      </Paper>
                    </Grid>
                  )}

                  {/* Review/Rating (if available) */}
                  {getOrderReview(selectedOrder) && (
                    <Grid item xs={12} md={6}>
                      <Paper sx={{ p: 2, borderRadius: 2 }}>
                        <Typography variant="h6" sx={{ mb: 2, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1 }}>
                          <TrendingIcon /> Review & Rating
                        </Typography>
                        <List dense>
                          <ListItem>
                            <ListItemText
                              primary="Rating"
                              secondary={getOrderReview(selectedOrder).rating || getOrderReview(selectedOrder).stars || getOrderReview(selectedOrder).Rating || 'N/A'}
                            />
                          </ListItem>
                          <ListItem>
                            <ListItemText
                              primary="Review"
                              secondary={getOrderReview(selectedOrder).review || getOrderReview(selectedOrder).comment || getOrderReview(selectedOrder).Review || getOrderReview(selectedOrder) || 'N/A'}
                            />
                          </ListItem>
                        </List>
                      </Paper>
                    </Grid>
                  )}

                  {/* Order Items */}
                  <Grid item xs={12}>
                    <Paper sx={{ p: 2, borderRadius: 2 }}>
                      <Typography variant="h6" sx={{ mb: 2, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1 }}>
                        <RestaurantIcon /> Order Items
                      </Typography>
                      <TableContainer>
                        <Table>
                          <TableHead>
                            <TableRow>
                              <TableCell sx={{ fontWeight: 700 }}>Item</TableCell>
                              <TableCell sx={{ fontWeight: 700 }}>Quantity</TableCell>
                              <TableCell sx={{ fontWeight: 700 }}>Price</TableCell>
                              <TableCell sx={{ fontWeight: 700 }}>Total</TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {selectedOrder.orderItems?.map((item, index) => (
                              <TableRow key={index}>
                                <TableCell>
                                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                                    <Avatar sx={{ width: 40, height: 40 }}><RestaurantIcon /></Avatar>
                                    <Box>
                                      <Typography variant="body2" sx={{ fontWeight: 600 }}>{item.dishId?.DishName || 'Unknown Item'}</Typography>
                                      <Typography variant="caption" color="text.secondary">{item.dishId?.DishDescription || 'No description'}</Typography>
                                    </Box>
                                  </Box>
                                </TableCell>
                                <TableCell>{item.quantity || item.qty || 0}</TableCell>
                                <TableCell>₹{Number(item.price || item.dishId?.DishPrice || 0).toFixed(2)}</TableCell>
                                <TableCell sx={{ fontWeight: 700 }}>₹{Number((item.quantity || item.qty || 0) * (item.price || item.dishId?.DishPrice || 0)).toFixed(2)}</TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </TableContainer>
                    </Paper>
                  </Grid>

                  {/* Order Summary */}
                  <Grid item xs={12}>
                    <Paper sx={{ p: 2, borderRadius: 2, bgcolor: 'grey.50' }}>
                      <Typography variant="h6" sx={{ mb: 2, fontWeight: 700 }}>Order Summary</Typography>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Typography variant="h5" sx={{ fontWeight: 700 }}>Total Amount</Typography>
                        <Typography variant="h4" sx={{ fontWeight: 900, color: 'success.main' }}>₹{Number(getOrderAmount(selectedOrder)).toFixed(2)}</Typography>
                      </Box>
                    </Paper>
                  </Grid>
                </Grid>
              </DialogContent>
              <DialogActions sx={{ p: 3 }}>
                <Button onClick={() => handlePrintOrder(selectedOrder)} startIcon={<PrintIcon />} variant="outlined">Print Receipt</Button>
                <Button onClick={handleCloseDialog} variant="contained">Close</Button>
              </DialogActions>
            </>
          ) : (
            <DialogContent>
              <Typography>No order selected or order data unavailable.</Typography>
            </DialogContent>
          )}
        </Dialog>

        {/* Floating Action Button */}
        <Fab color="primary" aria-label="refresh" sx={{ position: 'fixed', bottom: 16, right: 16 }} onClick={fetchOrders}>
          <RefreshIcon />
        </Fab>
      </Box>
    </Box>
  );
};

export default OrderHistory;