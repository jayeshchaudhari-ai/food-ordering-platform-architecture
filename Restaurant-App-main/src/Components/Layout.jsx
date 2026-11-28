import React from 'react';
import { styled, useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import MuiDrawer from '@mui/material/Drawer';
import MuiAppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import List from '@mui/material/List';
import Typography from '@mui/material/Typography';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import MenuIcon from '@mui/icons-material/Menu';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Avatar from '@mui/material/Avatar';
import Button from '@mui/material/Button';
import Tooltip from '@mui/material/Tooltip';

// Imports from old MyDrawer
import { useNavigate, useLocation } from 'react-router-dom';
import DashboardIcon from '@mui/icons-material/Dashboard';
import HowToRegIcon from '@mui/icons-material/HowToReg';
import StarIcon from '@mui/icons-material/Star';
import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCart';
import DinnerDiningIcon from '@mui/icons-material/DinnerDining';
import CollectionsIcon from '@mui/icons-material/Collections';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import LocalOfferIcon from '@mui/icons-material/LocalOffer';
import HistoryIcon from '@mui/icons-material/History';
import LogoutIcon from '@mui/icons-material/Logout';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import SettingsIcon from '@mui/icons-material/Settings';
import ChecklistRtlIcon from '@mui/icons-material/ChecklistRtl';
import TwoWheelerIcon from '@mui/icons-material/TwoWheeler';
import RoomPreferencesIcon from '@mui/icons-material/RoomPreferences';
import QrCode2Icon from '@mui/icons-material/QrCode2';
import RoomServiceIcon from '@mui/icons-material/RoomService';

const drawerWidth = 260;

const openedMixin = (theme) => ({
    width: drawerWidth,
    transition: theme.transitions.create('width', {
        easing: theme.transitions.easing.sharp,
        duration: theme.transitions.duration.enteringScreen,
    }),
    overflowX: 'hidden',
    borderRight: '1px solid rgba(0,0,0,0.05)',
    backgroundColor: '#fff',
    '&::-webkit-scrollbar': {
        display: 'none',
    },
    '-ms-overflow-style': 'none',
    'scrollbar-width': 'none',
});

const closedMixin = (theme) => ({
    transition: theme.transitions.create('width', {
        easing: theme.transitions.easing.sharp,
        duration: theme.transitions.duration.leavingScreen,
    }),
    overflowX: 'hidden',
    width: `calc(${theme.spacing(9)} + 1px)`,
    [theme.breakpoints.up('sm')]: {
        width: `calc(${theme.spacing(10)} + 1px)`,
    },
    borderRight: '1px solid rgba(0,0,0,0.05)',
    backgroundColor: '#fff',
    '&::-webkit-scrollbar': {
        display: 'none',
    },
    '-ms-overflow-style': 'none',
    'scrollbar-width': 'none',
});

const DrawerHeader = styled('div')(({ theme }) => ({
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-end',
    padding: theme.spacing(0, 1),
    // necessary for content to be below app bar
    ...theme.mixins.toolbar,
}));

const AppBar = styled(MuiAppBar, {
    shouldForwardProp: (prop) => prop !== 'open',
})(({ theme, open }) => ({
    zIndex: theme.zIndex.drawer + 1,
    transition: theme.transitions.create(['width', 'margin'], {
        easing: theme.transitions.easing.sharp,
        duration: theme.transitions.duration.leavingScreen,
    }),
    bgcolor: 'rgba(255, 255, 255, 0.9)',
    backdropFilter: 'blur(8px)',
    borderBottom: '1px solid rgba(0,0,0,0.05)',
    boxShadow: '0 4px 20px 0 rgba(0,0,0,0.02)',
    color: '#1a1a1a',
    ...(open && {
        marginLeft: drawerWidth,
        width: `calc(100% - ${drawerWidth}px)`,
        transition: theme.transitions.create(['width', 'margin'], {
            easing: theme.transitions.easing.sharp,
            duration: theme.transitions.duration.enteringScreen,
        }),
    }),
}));

const Drawer = styled(MuiDrawer, { shouldForwardProp: (prop) => prop !== 'open' })(
    ({ theme, open }) => ({
        width: drawerWidth,
        flexShrink: 0,
        whiteSpace: 'nowrap',
        boxSizing: 'border-box',
        ...(open && {
            ...openedMixin(theme),
            '& .MuiDrawer-paper': openedMixin(theme),
        }),
        ...(!open && {
            ...closedMixin(theme),
            '& .MuiDrawer-paper': closedMixin(theme),
        }),
    }),
);

export default function Layout({ children }) {
    const theme = useTheme();
    const [open, setOpen] = React.useState(false);
    const navigate = useNavigate();
    const location = useLocation();

    const handleDrawerOpen = () => {
        setOpen(true);
    };

    const handleDrawerClose = () => {
        setOpen(false);
    };

    // Get admin data from localStorage
    const adminData = JSON.parse(localStorage.getItem('adminData') || '{}');
    const isSuperAdmin = adminData.role === 'super_admin';

    const handleLogout = () => {
        localStorage.removeItem('adminToken');
        localStorage.removeItem('adminData');
        navigate('/login');
    };

    const menuItems = [
        { permission: 'dashboard', label: 'Dashboard', icon: <DashboardIcon color="primary" />, path: '/' },
        { permission: 'orders', label: 'Orders', icon: <AddShoppingCartIcon color="secondary" />, path: '/order' },
        { permission: 'orders', label: 'History', icon: <HistoryIcon color="info" />, path: '/orderhistory' },
        { permission: 'riders', label: 'Riders', icon: <TwoWheelerIcon color="secondary" />, path: '/riders' },
        { permission: 'dishes', label: 'Menu', icon: <DinnerDiningIcon color="primary" />, path: '/alldishes' },
        { permission: 'dishes', label: 'Add Dish', icon: <ChecklistRtlIcon color="success" />, path: '/adddishes' },
        { permission: 'customers', label: 'Customers', icon: <HowToRegIcon color="primary" />, path: '/customer' },
        { permission: 'reviews', label: 'Reviews', icon: <StarIcon color="warning" />, path: '/review' },
        { permission: 'banners', label: 'Banners', icon: <CollectionsIcon color="info" />, path: '/banners' },
        { permission: 'charges', label: 'Charges', icon: <LocalShippingIcon color="error" />, path: '/charges' },
        { permission: 'promocodes', label: 'Codes', icon: <LocalOfferIcon color="warning" />, path: '/promocodes' },
        { permission: 'dashboard', label: 'Check-In', icon: <RoomPreferencesIcon color="primary" />, path: '/reception/check-in' },
        { permission: 'dashboard', label: 'Room QR', icon: <QrCode2Icon color="secondary" />, path: '/reception/qr' },
        { permission: 'orders', label: 'Room Service', icon: <RoomServiceIcon color="info" />, path: '/room-history' },
        { permission: 'settings', label: 'Settings', icon: <SettingsIcon color="primary" />, path: '/settings' },
    ];

    const adminPermissions = isSuperAdmin ? menuItems.map(item => item.permission) : (adminData.permissions || []);

    return (
        <Box sx={{ display: 'flex' }}>
            <AppBar position="fixed" open={open} elevation={0} color="inherit" sx={{ bgcolor: '#fff', borderBottom: '1px solid rgba(0,0,0,0.05)', color: '#1a1a1a' }}>
                <Toolbar sx={{ minHeight: { xs: 64, sm: 70 } }}>
                    <IconButton
                        color="inherit"
                        aria-label="open drawer"
                        onClick={handleDrawerOpen}
                        edge="start"
                        sx={{
                            marginRight: 5,
                            ...(open && { display: 'none' }),
                            color: '#1976d2',
                            bgcolor: 'rgba(25, 118, 210, 0.04)'
                        }}
                    >
                        <MenuIcon />
                    </IconButton>
                    <Typography
                        variant='h6'
                        noWrap
                        component='div'
                        sx={{
                            flexGrow: 1,
                            fontWeight: 800,
                            letterSpacing: -0.5,
                            background: 'linear-gradient(45deg, #1976d2 30%, #42a5f5 90%)',
                            WebkitBackgroundClip: 'text',
                            WebkitTextFillColor: 'transparent',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 1
                        }}
                    >
                        New Regal Palace <Typography component="span" variant="caption" sx={{ bgcolor: '#e3f2fd', color: '#1976d2', px: 1, py: 0.5, borderRadius: 1, fontWeight: 700, WebkitTextFillColor: 'initial' }}>ADMIN</Typography>
                    </Typography>

                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        <Box sx={{ display: { xs: 'none', sm: 'flex' }, flexDirection: 'column', alignItems: 'flex-end', mr: 1 }}>
                            <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#1a1a1a', lineHeight: 1.2 }}>
                                {adminData.username || 'Admin'}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                                {adminData.role?.replace('_', ' ') || 'Manager'}
                            </Typography>
                        </Box>
                        <Avatar sx={{ bgcolor: '#1976d2', width: 36, height: 36, fontSize: '0.9rem', fontWeight: 700 }}>
                            {(adminData.username?.[0] || 'A').toUpperCase()}
                        </Avatar>
                    </Box>
                </Toolbar>
            </AppBar>
            <Drawer variant="permanent" open={open}>
                <DrawerHeader>
                    <IconButton onClick={handleDrawerClose}>
                        {theme.direction === 'rtl' ? <ChevronRightIcon /> : <ChevronLeftIcon />}
                    </IconButton>
                </DrawerHeader>
                <Divider />

                {/* User Card (Only visible when open) */}
                {open && (
                    <Box sx={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 2,
                        p: 2,
                        mx: 2,
                        mt: 2,
                        mb: 1,
                        background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)',
                        borderRadius: 3,
                        boxShadow: '0 2px 10px rgba(0,0,0,0.05)',
                        overflow: 'hidden'
                    }}>
                        <Avatar sx={{ bgcolor: '#fff', color: '#1976d2', fontWeight: 800 }}>
                            {(adminData.username?.[0] || 'A').toUpperCase()}
                        </Avatar>
                        <Box sx={{ minWidth: 0 }}>
                            <Typography variant="subtitle2" noWrap sx={{ fontWeight: 800 }}>
                                {adminData.username || 'Admin'}
                            </Typography>
                            <Typography variant="caption" noWrap display="block">
                                {adminData.role?.replace('_', ' ') || 'Admin'}
                            </Typography>
                        </Box>
                    </Box>
                )}

                <List sx={{ px: 1, flexGrow: 1, mt: open ? 0 : 2 }}>
                    {menuItems.filter(item => adminPermissions.includes(item.permission)).map((item) => {
                        const isActive = location.pathname === item.path;
                        return (
                            <ListItem key={item.path} disablePadding sx={{ display: 'block', mb: 1 }}>
                                <Tooltip title={!open ? item.label : ""} placement="right">
                                    <ListItemButton
                                        onClick={() => { navigate(item.path); }}
                                        selected={isActive}
                                        sx={{
                                            minHeight: 48,
                                            justifyContent: open ? 'initial' : 'center',
                                            px: 2.5,
                                            borderRadius: 3,
                                            bgcolor: isActive ? '#e3f2fd' : 'transparent',
                                            color: isActive ? '#1976d2' : '#555',
                                            '&.Mui-selected': { bgcolor: '#e3f2fd', '&:hover': { bgcolor: '#bbdefb' } },
                                        }}
                                    >
                                        <ListItemIcon
                                            sx={{
                                                minWidth: 0,
                                                mr: open ? 2 : 'auto',
                                                justifyContent: 'center',
                                                // color: isActive ? '#1976d2' : '#757575' // Removed to allow icon color prop
                                            }}
                                        >
                                            {item.icon}
                                        </ListItemIcon>
                                        <ListItemText primary={item.label} sx={{ opacity: open ? 1 : 0, fontWeight: isActive ? 700 : 500 }} />
                                    </ListItemButton>
                                </Tooltip>
                            </ListItem>
                        )
                    })}

                    {isSuperAdmin && (
                        <ListItem disablePadding sx={{ display: 'block', mt: 1 }}>
                            <Tooltip title={!open ? "Admin Mgmt" : ""} placement="right">
                                <ListItemButton
                                    onClick={() => { navigate('/admin-management'); }}
                                    selected={location.pathname === '/admin-management'}
                                    sx={{
                                        minHeight: 48,
                                        justifyContent: open ? 'initial' : 'center',
                                        px: 2.5,
                                        borderRadius: 3,
                                        border: open ? '1px dashed #bdbdbd' : 'none',
                                        bgcolor: location.pathname === '/admin-management' ? '#fff3e0' : 'transparent',
                                        color: location.pathname === '/admin-management' ? '#e65100' : '#555',
                                    }}
                                >
                                    <ListItemIcon
                                        sx={{
                                            minWidth: 0,
                                            mr: open ? 2 : 'auto',
                                            justifyContent: 'center',
                                            color: location.pathname === '/admin-management' ? '#e65100' : '#757575'
                                        }}
                                    >
                                        <AdminPanelSettingsIcon />
                                    </ListItemIcon>
                                    <ListItemText primary="Admin Mgmt" sx={{ opacity: open ? 1 : 0 }} />
                                </ListItemButton>
                            </Tooltip>
                        </ListItem>
                    )}
                </List>

                <Box sx={{ p: 1 }}>
                    <Tooltip title={!open ? "Logout" : ""} placement="right">
                        <ListItemButton
                            onClick={handleLogout}
                            sx={{
                                justifyContent: open ? 'initial' : 'center',
                                borderRadius: 3,
                                color: '#d32f2f',
                                bgcolor: '#ffebee',
                                '&:hover': { bgcolor: '#ffcdd2' }
                            }}
                        >
                            <ListItemIcon sx={{ minWidth: 0, mr: open ? 2 : 'auto', justifyContent: 'center', color: '#d32f2f' }}>
                                <LogoutIcon />
                            </ListItemIcon>
                            <ListItemText primary="Logout" sx={{ opacity: open ? 1 : 0, fontWeight: 700 }} />
                        </ListItemButton>
                    </Tooltip>
                </Box>
            </Drawer>
            <Box component="main" sx={{ flexGrow: 1 }}>
                <DrawerHeader />
                {children}
            </Box>
        </Box>
    );
}
