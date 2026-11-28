import api from '../utils/axiosConfig';
import React, { useEffect, useState } from 'react';
import {
  Toolbar,
  Typography,
  Box,
  Card,
  CardContent,
  Paper,
  CircularProgress,
  Grid,
  useTheme,
  useMediaQuery,
  Alert,
  Chip,
  Divider,
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
  Avatar,
  IconButton,
  Tooltip,
  Button
} from '@mui/material';
import {
  TrendingUp as TrendingUpIcon,
  AttachMoney as AttachMoneyIcon,
  People as PeopleIcon,
  PendingActions as PendingActionsIcon,
  LocalShipping as DeliveryIcon,
  CheckCircle as CompletedIcon,
  Cancel as CancelledIcon,
  Refresh as RefreshIcon,
  Visibility as ViewIcon,
  Restaurant as RestaurantIcon,
  Receipt as ReceiptIcon
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell
} from 'recharts';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import axios from 'axios';
import { API_BASE_URL } from '../config';

const Dashboard = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    totalOrders: 0,
    revenue: 0,
    customers: 0,
    pendingOrders: 0,
    completedOrders: 0,
    cancelledOrders: 0,
    averageOrderValue: 0,
    todayOrders: 0,
    todayRevenue: 0
  });
  const [loading, setLoading] = useState(true);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);
  const [ordersByDate, setOrdersByDate] = useState([]);
  const [topSelling, setTopSelling] = useState([]);
  const [topRevenue, setTopRevenue] = useState([]);
  const [orderStatusData, setOrderStatusData] = useState([]);
  const [recentOrders, setRecentOrders] = useState([]);
  const [dateRange, setDateRange] = useState({ start: null, end: null });
  const [error, setError] = useState('');
  const [lastRefresh, setLastRefresh] = useState(new Date());
  const [filteredOrdersCount, setFilteredOrdersCount] = useState(0);
  const [dateFilterLoading, setDateFilterLoading] = useState(false);

  // Helper to check if a date is today
  const isToday = (date) => {
    const d = new Date(date);
    const now = new Date();
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
  };

  // Helper to get order amount safely
  const getOrderAmount = (order) => {
    return order.totalAmount || order.orderAmount || order.OrderAmount || 0;
  };

  // Helper to get order date safely
  const getOrderDate = (order) => {
    const date = order.orderDate || order.OrderDate || order.createdAt || new Date();
    // Ensure we return a valid date
    const parsedDate = new Date(date);
    return isNaN(parsedDate.getTime()) ? new Date() : parsedDate;
  };

  // Helper to get order status safely
  const getOrderStatus = (order) => {
    return (order.OrderStatus || 'placed').toLowerCase();
  };

  // Fetch summary stats
  const fetchDashboardData = async () => {
    setLoading(true);
    setAnalyticsLoading(true);
    setDateFilterLoading(true);
    setError('');
    try {
      // Fetch orders data
      const ordersResponse = await api.get(`${API_BASE_URL}/orders`);
      const orders = Array.isArray(ordersResponse.data) ? ordersResponse.data : [];

      // Filter orders by date range if set
      let filteredOrders = orders;
      if (dateRange.start || dateRange.end) {
        console.log('🔍 Filtering orders by date range:', {
          start: dateRange.start,
          end: dateRange.end,
          totalOrders: orders.length
        });

        filteredOrders = orders.filter(order => {
          const orderDate = new Date(getOrderDate(order));
          // Set time to start of day for accurate comparison
          orderDate.setHours(0, 0, 0, 0);

          const startDate = dateRange.start ? new Date(dateRange.start) : null;
          const endDate = dateRange.end ? new Date(dateRange.end) : null;

          if (startDate) startDate.setHours(0, 0, 0, 0);
          if (endDate) endDate.setHours(23, 59, 59, 999); // End of day

          if (startDate && endDate) {
            return orderDate >= startDate && orderDate <= endDate;
          } else if (startDate) {
            return orderDate >= startDate;
          } else if (endDate) {
            return orderDate <= endDate;
          }
          return true;
        });

        console.log('✅ Filtered orders result:', {
          filteredCount: filteredOrders.length,
          sampleOrderDates: filteredOrders.slice(0, 3).map(o => getOrderDate(o))
        });
      }

      // Update filtered orders count
      setFilteredOrdersCount(filteredOrders.length);

      // Calculate comprehensive stats
      const totalOrders = filteredOrders.length;
      const revenue = filteredOrders.reduce((sum, order) => sum + getOrderAmount(order), 0);
      const uniqueCustomers = new Set(filteredOrders.map(order => order.customerId?._id || order.customerId)).size;

      const pendingOrders = filteredOrders.filter(order =>
        ['placed', 'preparing', 'ready', 'dispatch'].includes(getOrderStatus(order))
      ).length;

      const completedOrders = filteredOrders.filter(order =>
        getOrderStatus(order) === 'delivered'
      ).length;

      const cancelledOrders = filteredOrders.filter(order =>
        getOrderStatus(order) === 'cancelled'
      ).length;

      const averageOrderValue = totalOrders > 0 ? revenue / totalOrders : 0;

      // Today's stats
      const todayOrders = filteredOrders.filter(order => isToday(getOrderDate(order)));
      const todayRevenue = todayOrders.reduce((sum, order) => sum + getOrderAmount(order), 0);

      setStats({
        totalOrders,
        revenue,
        customers: uniqueCustomers,
        pendingOrders,
        completedOrders,
        cancelledOrders,
        averageOrderValue,
        todayOrders: todayOrders.length,
        todayRevenue
      });

      // Process orders by date for charts
      let ordersByDateArray;

      if (dateRange.start || dateRange.end) {
        // When date range is selected, show data by actual dates
        const ordersByDateMap = filteredOrders.reduce((acc, order) => {
          const date = new Date(getOrderDate(order));
          const dateKey = date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric'
          });

          if (!acc[dateKey]) {
            acc[dateKey] = { totalOrders: 0, totalRevenue: 0, date: date };
          }

          acc[dateKey].totalOrders += 1;
          acc[dateKey].totalRevenue += getOrderAmount(order);

          return acc;
        }, {});

        // Convert to array and sort by date
        ordersByDateArray = Object.values(ordersByDateMap)
          .sort((a, b) => a.date - b.date)
          .map(item => ({
            _id: item.date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
            totalOrders: item.totalOrders,
            totalRevenue: Math.round(item.totalRevenue * 100) / 100
          }));
      } else {
        // When no date range, show data by day of week
        const ordersByDateMap = filteredOrders.reduce((acc, order) => {
          const date = new Date(getOrderDate(order));
          const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });

          if (!acc[dayName]) {
            acc[dayName] = { totalOrders: 0, totalRevenue: 0 };
          }

          acc[dayName].totalOrders += 1;
          acc[dayName].totalRevenue += getOrderAmount(order);

          return acc;
        }, {});

        // Convert to array and sort by day
        const daysOrder = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        ordersByDateArray = daysOrder
          .filter(day => ordersByDateMap[day])
          .map(day => ({
            _id: day,
            totalOrders: ordersByDateMap[day].totalOrders,
            totalRevenue: Math.round(ordersByDateMap[day].totalRevenue * 100) / 100
          }));
      }

      setOrdersByDate(ordersByDateArray);

      // Process top selling items
      const dishSales = filteredOrders.reduce((acc, order) => {
        order.orderItems?.forEach(item => {
          const dishName = item.dishId?.DishName || 'Unknown Dish';
          const quantity = item.quantity || item.qty || 0;
          const price = item.price || item.dishId?.DishPrice || 0;

          if (!acc[dishName]) {
            acc[dishName] = { totalSold: 0, totalRevenue: 0 };
          }
          acc[dishName].totalSold += quantity;
          acc[dishName].totalRevenue += (quantity * price);
        });
        return acc;
      }, {});

      // Convert to arrays and sort
      const topSellingArray = Object.entries(dishSales)
        .map(([dishName, data]) => ({
          dishName,
          totalSold: data.totalSold
        }))
        .sort((a, b) => b.totalSold - a.totalSold)
        .slice(0, 5);

      const topRevenueArray = Object.entries(dishSales)
        .map(([dishName, data]) => ({
          dishName,
          totalRevenue: Math.round(data.totalRevenue * 100) / 100
        }))
        .sort((a, b) => b.totalRevenue - a.totalRevenue)
        .slice(0, 5);

      setTopSelling(topSellingArray);
      setTopRevenue(topRevenueArray);

      // Process order status data for pie chart
      const statusCounts = filteredOrders.reduce((acc, order) => {
        const status = getOrderStatus(order);
        acc[status] = (acc[status] || 0) + 1;
        return acc;
      }, {});

      const orderStatusArray = Object.entries(statusCounts).map(([status, count]) => ({
        name: status.charAt(0).toUpperCase() + status.slice(1),
        value: count
      }));

      setOrderStatusData(orderStatusArray);

      // Get recent orders
      const recentOrdersArray = filteredOrders
        .sort((a, b) => new Date(getOrderDate(b)) - new Date(getOrderDate(a)))
        .slice(0, 5)
        .map(order => ({
          _id: order._id,
          customerName: order.customerId?.CustomerName || 'Unknown Customer',
          amount: getOrderAmount(order),
          status: getOrderStatus(order),
          date: getOrderDate(order),
          items: order.orderItems?.length || 0
        }));

      setRecentOrders(recentOrdersArray);

    } catch (err) {
      console.error('Error fetching dashboard data:', err);
      setError(err.message || 'Error fetching dashboard data');
    } finally {
      setLoading(false);
      setAnalyticsLoading(false);
      setDateFilterLoading(false);
      setLastRefresh(new Date());
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [dateRange]);

  // Auto-refresh every 30 seconds - DISABLED
  // useEffect(() => {
  //   const interval = setInterval(() => {
  //     fetchDashboardData();
  //   }, 30000);

  //   return () => clearInterval(interval);
  // }, []);

  const handleRefresh = () => {
    fetchDashboardData();
  };

  // Quick date preset handlers
  const handleDatePreset = (preset) => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    switch (preset) {
      case 'today':
        setDateRange({ start: today, end: today });
        break;
      case 'week':
        const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
        setDateRange({ start: weekAgo, end: today });
        break;
      case 'month':
        const monthAgo = new Date(today.getFullYear(), today.getMonth() - 1, today.getDate());
        setDateRange({ start: monthAgo, end: today });
        break;
      default:
        break;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'placed': return '#ff9800';
      case 'preparing': return '#2196f3';
      case 'ready': return '#4caf50';
      case 'dispatch': return '#9c27b0';
      case 'delivered': return '#2e7d32';
      case 'cancelled': return '#d32f2f';
      default: return '#757575';
    }
  };

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D'];

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="100vh" bgcolor="#f8f9fa">
        <CircularProgress size={60} thickness={4} />
      </Box>
    );
  }

  return (
    <Box sx={{ display: "flex", flexDirection: "column", minHeight: '100vh', bgcolor: '#f8f9fa' }}>
      <Box component="main" sx={{ flexGrow: 1, p: { xs: 1, sm: 2, md: 4, lg: 6 }, maxWidth: { xs: '100%', md: 1400 }, mx: 'auto', width: '100%' }}>


        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
            {error}
          </Alert>
        )}

        <Grid container spacing={{ xs: 2, sm: 3, md: 4 }} sx={{ mt: { xs: 1, sm: 2 }, mb: { xs: 2, sm: 4 } }}>
          <Grid item xs={12}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: { xs: 3, sm: 4 }, flexWrap: 'wrap', gap: 2 }}>
              <Box>
                <Typography variant="h4" sx={{ fontWeight: 800, color: '#1a1a1a', letterSpacing: -0.5, mb: 1 }}>
                  Dashboard Overview
                </Typography>
                <Typography variant="body1" color="text.secondary">
                  Welcome back! Here's what's happening with your restaurant today.
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, bgcolor: '#fff', p: 1, borderRadius: 3, boxShadow: '0 2px 10px rgba(0,0,0,0.03)' }}>
                <Chip
                  label={`Updated: ${lastRefresh.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
                  size="small"
                  sx={{ bgcolor: '#f5f5f5', fontWeight: 600, color: 'text.secondary' }}
                />
                <Tooltip title="Refresh Data">
                  <IconButton onClick={handleRefresh} size="small" sx={{ bgcolor: '#e3f2fd', color: '#1976d2', '&:hover': { bgcolor: '#bbdefb' } }}>
                    <RefreshIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              </Box>
            </Box>
          </Grid>

          {/* Stats Cards */}
          <Grid container spacing={3} sx={{ mb: 5 }}>
            {[
              {
                title: 'Total Orders',
                value: stats.totalOrders?.toLocaleString() || '0',
                icon: <TrendingUpIcon sx={{ fontSize: 32 }} />,
                color: '#2196f3',
                bgcolor: '#e3f2fd',
                loading: loading
              },
              {
                title: 'Total Revenue',
                value: `₹${Number(stats.revenue).toFixed(0)}`,
                icon: <AttachMoneyIcon sx={{ fontSize: 32 }} />,
                color: '#4caf50',
                bgcolor: '#e8f5e9',
                loading: loading
              },
              {
                title: 'Customers',
                value: stats.customers?.toLocaleString() || '0',
                icon: <PeopleIcon sx={{ fontSize: 32 }} />,
                color: '#ff9800',
                bgcolor: '#fff3e0',
                loading: loading
              },
              {
                title: 'Pending',
                value: stats.pendingOrders?.toLocaleString() || '0',
                icon: <PendingActionsIcon sx={{ fontSize: 32 }} />,
                color: '#f44336',
                bgcolor: '#ffebee',
                loading: loading
              },
              {
                title: 'Completed',
                value: stats.completedOrders?.toLocaleString() || '0',
                icon: <CompletedIcon sx={{ fontSize: 32 }} />,
                color: '#009688',
                bgcolor: '#e0f2f1',
                loading: loading
              },
              {
                title: 'Avg Value',
                value: `₹${Number(stats.averageOrderValue).toFixed(0)}`,
                icon: <ReceiptIcon sx={{ fontSize: 32 }} />,
                color: '#9c27b0',
                bgcolor: '#f3e5f5',
                loading: loading
              },
              {
                title: "Today's Orders",
                value: stats.todayOrders?.toLocaleString() || '0',
                icon: <RestaurantIcon sx={{ fontSize: 32 }} />,
                color: '#3f51b5',
                bgcolor: '#e8eaf6',
                loading: loading
              },
              {
                title: "Today's Rev",
                value: `₹${Boolean(stats.todayRevenue) ? stats.todayRevenue.toLocaleString() : '0'}`,
                icon: <DeliveryIcon sx={{ fontSize: 32 }} />,
                color: '#673ab7',
                bgcolor: '#ede7f6',
                loading: loading
              }
            ].map((card, index) => (
              <Grid item xs={12} sm={6} md={3} key={index}>
                <Paper
                  elevation={0}
                  sx={{
                    p: 3,
                    height: '100%',
                    borderRadius: 4,
                    bgcolor: '#fff',
                    boxShadow: '0 4px 20px 0 rgba(0,0,0,0.02), 0 0 2px 0 rgba(0,0,0,0.05)',
                    transition: 'all 0.3s ease',
                    '&:hover': {
                      transform: 'translateY(-4px)',
                      boxShadow: '0 12px 30px 0 rgba(0,0,0,0.08)'
                    },
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between'
                  }}
                >
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                    <Box>
                      <Typography variant="subtitle2" sx={{ fontWeight: 600, color: 'text.secondary', mb: 0.5, fontSize: '0.875rem' }}>
                        {card.title}
                      </Typography>
                      <Typography variant="h4" component="div" sx={{ fontWeight: 800, color: '#1a1a1a' }}>
                        {card.loading ? <CircularProgress size={28} thickness={5} /> : card.value}
                      </Typography>
                    </Box>
                    <Box sx={{
                      p: 1.5,
                      borderRadius: 3,
                      bgcolor: card.bgcolor,
                      color: card.color,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      {card.icon}
                    </Box>
                  </Box>
                </Paper>
              </Grid>
            ))}
          </Grid>

          {/* Date Range Filter */}
          {/* Date Range Filter */}
          <Paper elevation={0} sx={{ mt: { xs: 1, sm: 2 }, mb: { xs: 3, sm: 5 }, p: { xs: 2, sm: 3 }, display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: { xs: 2, sm: 3 }, alignItems: 'center', borderRadius: 4, bgcolor: '#fff', width: '100%', boxShadow: '0 4px 20px 0 rgba(0,0,0,0.02), 0 0 2px 0 rgba(0,0,0,0.05)', justifyContent: 'space-between' }}>
            {/* Quick Preset Buttons */}
            <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
              <Typography variant="body2" sx={{ fontWeight: 700, color: 'text.secondary', mr: 1, fontSize: '0.875rem' }}>
                FILTER BY:
              </Typography>
              {['today', 'week', 'month'].map((preset) => (
                <button
                  key={preset}
                  onClick={() => handleDatePreset(preset)}
                  style={{
                    padding: '6px 16px',
                    borderRadius: '8px',
                    border: dateRange.start && dateRange.end && dateRange.start.toDateString() === new Date().toDateString() && preset === 'today' ? 'none' : '1px solid #e0e0e0',
                    background: dateRange.start && dateRange.end && dateRange.start.toDateString() === new Date().toDateString() && preset === 'today' ? '#2196f3' : 'transparent',
                    color: dateRange.start && dateRange.end && dateRange.start.toDateString() === new Date().toDateString() && preset === 'today' ? 'white' : '#757575',
                    fontWeight: 600,
                    cursor: 'pointer',
                    fontSize: '0.875rem',
                    transition: 'all 0.2s'
                  }}
                >
                  {preset === 'week' ? 'This Week' : preset === 'month' ? 'This Month' : 'Today'}
                </button>
              ))}
            </Box>

            <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap', width: { xs: '100%', md: 'auto' } }}>
              <LocalizationProvider dateAdapter={AdapterDateFns}>
                <Box sx={{ display: 'flex', gap: 1 }}>
                  <DatePicker
                    label="From"
                    value={dateRange.start}
                    onChange={date => setDateRange(r => ({ ...r, start: date }))}
                    slotProps={{ textField: { size: 'small', sx: { width: 140 } } }}
                    maxDate={dateRange.end || undefined}
                  />
                  <DatePicker
                    label="To"
                    value={dateRange.end}
                    onChange={date => setDateRange(r => ({ ...r, end: date }))}
                    slotProps={{ textField: { size: 'small', sx: { width: 140 } } }}
                    minDate={dateRange.start || undefined}
                  />
                </Box>
              </LocalizationProvider>

              <button
                onClick={() => setDateRange({ start: null, end: null })}
                disabled={!dateRange.start && !dateRange.end}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: !dateRange.start && !dateRange.end ? '#ccc' : '#d32f2f',
                  cursor: !dateRange.start && !dateRange.end ? 'default' : 'pointer',
                  fontWeight: 600,
                  fontSize: '0.875rem'
                }}
              >
                Clear
              </button>
            </Box>
          </Paper>

          {/* Analytics Charts */}
          <Grid container spacing={3} sx={{ mb: 4 }}>
            {/* Orders Over Time */}
            <Grid item xs={12} md={6}>
              <Paper elevation={0} sx={{ p: 4, height: '100%', minHeight: 400, borderRadius: 4, bgcolor: '#fff', boxShadow: '0 4px 20px 0 rgba(0,0,0,0.02), 0 0 2px 0 rgba(0,0,0,0.05)' }}>
                <Typography variant="h6" sx={{ mb: 3, fontWeight: 800, color: '#1a1a1a' }}>Orders Trend</Typography>
                {analyticsLoading ? <CircularProgress /> : (
                  <Box sx={{ width: '100%', height: 300 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={ordersByDate} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                        <XAxis dataKey="_id" tick={{ fontSize: 12, fill: '#757575' }} axisLine={false} tickLine={false} dy={10} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#757575' }} axisLine={false} tickLine={false} />
                        <RechartsTooltip cursor={{ fill: '#f5f5f5' }} contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                        <Bar dataKey="totalOrders" fill="#2196f3" radius={[6, 6, 0, 0]} barSize={32} />
                      </BarChart>
                    </ResponsiveContainer>
                  </Box>
                )}
              </Paper>
            </Grid>
            {/* Revenue Over Time */}
            <Grid item xs={12} md={6}>
              <Paper elevation={0} sx={{ p: 4, height: '100%', minHeight: 400, borderRadius: 4, bgcolor: '#fff', boxShadow: '0 4px 20px 0 rgba(0,0,0,0.02), 0 0 2px 0 rgba(0,0,0,0.05)' }}>
                <Typography variant="h6" sx={{ mb: 3, fontWeight: 800, color: '#1a1a1a' }}>Revenue Trend</Typography>
                {analyticsLoading ? <CircularProgress /> : (
                  <Box sx={{ width: '100%', height: 300 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={ordersByDate} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                        <XAxis dataKey="_id" tick={{ fontSize: 12, fill: '#757575' }} axisLine={false} tickLine={false} dy={10} />
                        <YAxis tick={{ fontSize: 12, fill: '#757575' }} axisLine={false} tickLine={false} />
                        <RechartsTooltip contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                        <Line type="monotone" dataKey="totalRevenue" stroke="#4caf50" strokeWidth={3} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </Box>
                )}
              </Paper>
            </Grid>
            {/* Order Status Distribution */}
            <Grid item xs={12} md={6}>
              <Paper elevation={0} sx={{ p: 4, height: '100%', minHeight: 400, borderRadius: 4, bgcolor: '#fff', boxShadow: '0 4px 20px 0 rgba(0,0,0,0.02), 0 0 2px 0 rgba(0,0,0,0.05)' }}>
                <Typography variant="h6" sx={{ mb: 3, fontWeight: 800, color: '#1a1a1a' }}>Status Distribution</Typography>
                {analyticsLoading ? <CircularProgress /> : (
                  <Box sx={{ width: '100%', height: 300 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={orderStatusData}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={100}
                          paddingAngle={5}
                          dataKey="value"
                        >
                          {orderStatusData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} stroke="none" />
                          ))}
                        </Pie>
                        <RechartsTooltip contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                        <Legend layout="vertical" verticalAlign="middle" align="right" />
                      </PieChart>
                    </ResponsiveContainer>
                  </Box>
                )}
              </Paper>
            </Grid>
            {/* Top 5 Selling Items */}
            <Grid item xs={12} md={6}>
              <Paper elevation={0} sx={{ p: 4, height: '100%', minHeight: 400, borderRadius: 4, bgcolor: '#fff', boxShadow: '0 4px 20px 0 rgba(0,0,0,0.02), 0 0 2px 0 rgba(0,0,0,0.05)' }}>
                <Typography variant="h6" sx={{ mb: 3, fontWeight: 800, color: '#1a1a1a' }}>Top Dishes (Qty)</Typography>
                {analyticsLoading ? <CircularProgress /> : (
                  <Box sx={{ width: '100%', height: 300 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={topSelling} layout="vertical" margin={{ top: 0, right: 30, left: 20, bottom: 0 }} barSize={24}>
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f0f0f0" />
                        <XAxis type="number" hide />
                        <YAxis dataKey="dishName" type="category" width={100} tick={{ fontSize: 12, fill: '#757575' }} axisLine={false} tickLine={false} />
                        <RechartsTooltip cursor={{ fill: '#f5f5f5' }} contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                        <Bar dataKey="totalSold" fill="#9c27b0" radius={[0, 4, 4, 0]} label={{ position: 'right', fill: '#666', fontSize: 12 }} />
                      </BarChart>
                    </ResponsiveContainer>
                  </Box>
                )}
              </Paper>
            </Grid>
            {/* Top 5 Revenue Items */}
            <Grid item xs={12} md={6}>
              <Paper elevation={0} sx={{ p: 4, height: '100%', minHeight: 400, borderRadius: 4, bgcolor: '#fff', boxShadow: '0 4px 20px 0 rgba(0,0,0,0.02), 0 0 2px 0 rgba(0,0,0,0.05)' }}>
                <Typography variant="h6" sx={{ mb: 3, fontWeight: 800, color: '#1a1a1a' }}>Top Revenue Sources</Typography>
                {analyticsLoading ? <CircularProgress /> : (
                  <Box sx={{ width: '100%', height: 300 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={topRevenue} layout="vertical" margin={{ top: 0, right: 40, left: 20, bottom: 0 }} barSize={24}>
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f0f0f0" />
                        <XAxis type="number" hide />
                        <YAxis dataKey="dishName" type="category" width={100} tick={{ fontSize: 12, fill: '#757575' }} axisLine={false} tickLine={false} />
                        <RechartsTooltip cursor={{ fill: '#f5f5f5' }} contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                        <Bar dataKey="totalRevenue" fill="#009688" radius={[0, 4, 4, 0]} label={{ position: 'right', fill: '#666', fontSize: 12, formatter: (val) => `₹${val}` }} />
                      </BarChart>
                    </ResponsiveContainer>
                  </Box>
                )}
              </Paper>
            </Grid>
            {/* Recent Orders */}
            <Grid item xs={12} md={6}>
              <Paper elevation={0} sx={{ p: 4, height: '100%', minHeight: 400, borderRadius: 4, bgcolor: '#fff', boxShadow: '0 4px 20px 0 rgba(0,0,0,0.02), 0 0 2px 0 rgba(0,0,0,0.05)' }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                  <Typography variant="h6" sx={{ fontWeight: 800, color: '#1a1a1a' }}>Recent Orders</Typography>
                  <Button size="small" onClick={() => navigate('/orderhistory')} sx={{ borderRadius: 2 }}>View All</Button>
                </Box>
                {analyticsLoading ? <CircularProgress /> : (
                  <List sx={{ p: 0 }}>
                    {recentOrders.map((order, index) => (
                      <React.Fragment key={order._id}>
                        <ListItem
                          alignItems="center"
                          sx={{
                            px: 2,
                            py: 1.5,
                            borderRadius: 2,
                            mb: 1,
                            bgcolor: '#f8f9fa',
                            '&:hover': { bgcolor: '#f0f4f8' },
                            transition: 'all 0.2s'
                          }}
                        >
                          <ListItemAvatar>
                            <Avatar sx={{ bgcolor: getStatusColor(order.status), width: 36, height: 36, fontSize: '0.875rem', fontWeight: 700 }}>
                              {order.customerName.charAt(0).toUpperCase()}
                            </Avatar>
                          </ListItemAvatar>
                          <ListItemText
                            primary={
                              <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#2c3e50' }}>{order.customerName}</Typography>
                            }
                            secondary={
                              <Typography variant="caption" color="text.secondary">{new Date(order.date).toLocaleDateString()}</Typography>
                            }
                          />
                          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 0.5 }}>
                            <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#2e7d32' }}>
                              ₹{Number(order.amount).toFixed(0)}
                            </Typography>
                            <Chip
                              label={order.status}
                              size="small"
                              sx={{
                                height: 20,
                                fontSize: '0.7rem',
                                bgcolor: `${getStatusColor(order.status)}15`,
                                color: getStatusColor(order.status),
                                fontWeight: 600,
                                textTransform: 'capitalize',
                                border: 'none'
                              }}
                            />
                          </Box>
                        </ListItem>
                      </React.Fragment>
                    ))}
                    {recentOrders.length === 0 && (
                      <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 2 }}>
                        No recent orders found
                      </Typography>
                    )}
                  </List>
                )}
              </Paper>
            </Grid>
          </Grid>
        </Grid>
      </Box>
    </Box>
  );
};

export default Dashboard;
