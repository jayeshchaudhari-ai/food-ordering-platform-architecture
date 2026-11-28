import React from 'react';
import { BottomNavigation, BottomNavigationAction, Paper, Badge, Box } from '@mui/material';
import { useLocation, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import FastfoodIcon from '@mui/icons-material/Fastfood';
import ListAltIcon from '@mui/icons-material/ListAlt';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import PersonIcon from '@mui/icons-material/Person';
import HomeIcon from '@mui/icons-material/Home';
import CelebrationIcon from '@mui/icons-material/Celebration';

const BottomNavBar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { noOfItems } = useSelector(state => state.cart);

  // Navigation items with correct paths matching the router
  const navItems = [
    {
      label: 'Home',
      icon: <HomeIcon />,
      path: `/`,
      match: (path) => path === `/`
    },
    {
      label: 'Orders',
      icon: <ListAltIcon />,
      path: `/Orders`,
      match: (path) => path === '/Orders'
    },
    {
      label: 'Events',
      icon: <CelebrationIcon />,
      path: `/events`,
      match: (path) => path === '/events'
    },
    {
      label: 'Profile',
      icon: <PersonIcon />,
      path: `/profile`,
      match: (path) => path === '/profile'
    },
  ];

  // Find current active tab
  const currentTab = navItems.findIndex(item => item.match(location.pathname));

  const handleNavigation = (newPath) => {
    navigate(newPath);
  };

  return (
    <Paper
      elevation={0}
      sx={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 1200,
        width: '100%',
        borderRadius: '24px 24px 0 0',
        overflow: 'hidden',
        background: 'rgba(255, 255, 255, 0.9)',
        backdropFilter: 'blur(20px)',
        borderTop: '1px solid rgba(255, 255, 255, 0.5)',
        boxShadow: '0 -4px 20px rgba(0,0,0,0.05)',
      }}
    >
      <BottomNavigation
        value={currentTab >= 0 ? currentTab : 0}
        onChange={(event, newValue) => {
          handleNavigation(navItems[newValue].path);
        }}
        showLabels={false}
        sx={{
          bgcolor: 'transparent',
          height: 70,
          '& .MuiBottomNavigationAction-root': {
            color: '#999',
            minWidth: 'auto',
            padding: '6px 12px',
            transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
            '&.Mui-selected': {
              color: '#1976d2',
              flex: 1.2,
              '& .MuiSvgIcon-root': {
                transform: 'translateY(-4px) scale(1.1)',
                filter: 'drop-shadow(0 4px 8px rgba(25, 118, 210, 0.2))'
              }
            },
            '&:hover:not(.Mui-selected)': {
              color: '#666'
            }
          },
          '& .MuiBottomNavigationAction-label': {
            display: 'none'
          }
        }}
      >
        {navItems.map((item, index) => (
          <BottomNavigationAction
            key={index}
            icon={
              <Box sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                height: '100%'
              }}>
                {/* Icon */}
                <Box sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  '& .MuiSvgIcon-root': {
                    fontSize: 24,
                    transition: 'all 0.3s ease'
                  }
                }}>
                  {item.icon}
                </Box>

                {/* Label (Only visible when active) */}
                <Box sx={{
                  maxWidth: currentTab === index ? 100 : 0,
                  overflow: 'hidden',
                  whiteSpace: 'nowrap',
                  opacity: currentTab === index ? 1 : 0,
                  transition: 'all 0.4s ease',
                  fontWeight: 600,
                  fontSize: 14,
                  letterSpacing: 0.5
                }}>
                  {item.label}
                </Box>
              </Box>
            }
          />
        ))}
      </BottomNavigation>
    </Paper>

  );
};

export default BottomNavBar;