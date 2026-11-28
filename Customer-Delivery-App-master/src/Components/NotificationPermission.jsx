import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Alert,
  Chip,
  IconButton,
  Collapse,
  Paper,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Divider,
  Fade,
  Zoom
} from '@mui/material';
import {
  Notifications as NotificationsIcon,
  NotificationsActive as NotificationsActiveIcon,
  NotificationsOff as NotificationsOffIcon,
  CheckCircle as CheckCircleIcon,
  Warning as WarningIcon,
  Info as InfoIcon,
  ExpandMore as ExpandMoreIcon,
  ExpandLess as ExpandLessIcon,
  VolumeUp as VolumeUpIcon,
  Settings as SettingsIcon
} from '@mui/icons-material';
import { useSocket } from '../context/SocketContext';

const NotificationPermission = () => {
  const { 
    notificationPermission, 
    isNotificationSupported, 
    requestNotificationPermission,
    testNotification,
    isConnected
  } = useSocket();
  
  const [expanded, setExpanded] = useState(false);
  const [showTestResult, setShowTestResult] = useState(false);

  const handleRequestPermission = async () => {
    const success = await requestNotificationPermission();
    if (success) {
      setShowTestResult(true);
      setTimeout(() => setShowTestResult(false), 3000);
    }
  };

  const handleTestNotification = () => {
    testNotification();
    setShowTestResult(true);
    setTimeout(() => setShowTestResult(false), 3000);
  };

  const getPermissionStatus = () => {
    if (!isNotificationSupported) {
      return {
        status: 'unsupported',
        color: 'error',
        icon: <NotificationsOffIcon />,
        text: 'Not Supported',
        description: 'Your browser does not support notifications'
      };
    }

    switch (notificationPermission) {
      case 'granted':
        return {
          status: 'granted',
          color: 'success',
          icon: <NotificationsActiveIcon />,
          text: 'Enabled',
          description: 'You will receive order updates even when the app is closed'
        };
      case 'denied':
        return {
          status: 'denied',
          color: 'error',
          icon: <NotificationsOffIcon />,
          text: 'Blocked',
          description: 'Notifications are blocked. Please enable them in browser settings'
        };
      default:
        return {
          status: 'default',
          color: 'warning',
          icon: <NotificationsIcon />,
          text: 'Not Enabled',
          description: 'Enable notifications to receive order updates'
        };
    }
  };

  const permissionInfo = getPermissionStatus();

  // Don't show if notifications are not supported
  if (!isNotificationSupported) {
    return null;
  }

  // Don't show if notifications are already granted
  if (notificationPermission === 'granted') {
    return (
      <Fade in timeout={500}>
        <Card sx={{ 
          mb: 2, 
          borderRadius: 2,
          background: 'linear-gradient(135deg, #4caf50 0%, #45a049 100%)',
          color: 'white'
        }}>
          <CardContent sx={{ p: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <NotificationsActiveIcon sx={{ fontSize: 24 }} />
              <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                Notifications Enabled
              </Typography>
              <Chip 
                label="Active"
                color="success"
                size="small"
                sx={{ 
                  bgcolor: 'rgba(255,255,255,0.2)',
                  color: 'white',
                  fontWeight: 600
                }}
              />
            </Box>
            <Typography variant="body2" sx={{ mt: 1, opacity: 0.9 }}>
              You'll receive real-time order updates even when the app is closed.
            </Typography>
            
            <Box sx={{ mt: 2, display: 'flex', gap: 1 }}>
              <Button
                variant="outlined"
                size="small"
                startIcon={<VolumeUpIcon />}
                onClick={handleTestNotification}
                sx={{ 
                  borderColor: 'rgba(255,255,255,0.5)',
                  color: 'white',
                  '&:hover': {
                    borderColor: 'white',
                    bgcolor: 'rgba(255,255,255,0.1)'
                  }
                }}
              >
                Test Notification
              </Button>
              
              <IconButton
                size="small"
                onClick={() => setExpanded(!expanded)}
                sx={{ color: 'white' }}
              >
                {expanded ? <ExpandLessIcon /> : <ExpandMoreIcon />}
              </IconButton>
            </Box>

            <Collapse in={expanded}>
              <Paper sx={{ 
                mt: 2, 
                p: 2, 
                bgcolor: 'rgba(255,255,255,0.1)',
                borderRadius: 1
              }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
                  Notification Features:
                </Typography>
                <List dense sx={{ p: 0 }}>
                  <ListItem sx={{ p: 0 }}>
                    <ListItemIcon sx={{ minWidth: 32 }}>
                      <CheckCircleIcon sx={{ fontSize: 16, color: '#4caf50' }} />
                    </ListItemIcon>
                    <ListItemText 
                      primary="Real-time order status updates"
                      primaryTypographyProps={{ fontSize: '0.875rem' }}
                    />
                  </ListItem>
                  <ListItem sx={{ p: 0 }}>
                    <ListItemIcon sx={{ minWidth: 32 }}>
                      <CheckCircleIcon sx={{ fontSize: 16, color: '#4caf50' }} />
                    </ListItemIcon>
                    <ListItemText 
                      primary="Works even when app is closed"
                      primaryTypographyProps={{ fontSize: '0.875rem' }}
                    />
                  </ListItem>
                  <ListItem sx={{ p: 0 }}>
                    <ListItemIcon sx={{ minWidth: 32 }}>
                      <CheckCircleIcon sx={{ fontSize: 16, color: '#4caf50' }} />
                    </ListItemIcon>
                    <ListItemText 
                      primary="Click to open orders page"
                      primaryTypographyProps={{ fontSize: '0.875rem' }}
                    />
                  </ListItem>
                </List>
              </Paper>
            </Collapse>
          </CardContent>
        </Card>
      </Fade>
    );
  }

  return (
    <Fade in timeout={500}>
      <Card sx={{ 
        mb: 2, 
        borderRadius: 2,
        background: notificationPermission === 'denied' 
          ? 'linear-gradient(135deg, #f44336 0%, #d32f2f 100%)'
          : 'linear-gradient(135deg, #ff9800 0%, #f57c00 100%)',
        color: 'white'
      }}>
        <CardContent sx={{ p: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
            {permissionInfo.icon}
            <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
              Browser Notifications
            </Typography>
            <Chip 
              label={permissionInfo.text}
              color={permissionInfo.color}
              size="small"
              sx={{ 
                bgcolor: 'rgba(255,255,255,0.2)',
                color: 'white',
                fontWeight: 600
              }}
            />
          </Box>
          
          <Typography variant="body2" sx={{ mb: 2, opacity: 0.9 }}>
            {permissionInfo.description}
          </Typography>

          {notificationPermission === 'denied' ? (
            <Alert 
              severity="warning" 
              sx={{ 
                mb: 2,
                bgcolor: 'rgba(255,255,255,0.1)',
                color: 'white',
                '& .MuiAlert-icon': { color: 'white' }
              }}
            >
              <Typography variant="body2">
                Notifications are blocked. To enable them:
              </Typography>
              <List dense sx={{ p: 0, mt: 1 }}>
                <ListItem sx={{ p: 0 }}>
                  <ListItemIcon sx={{ minWidth: 24 }}>
                    <InfoIcon sx={{ fontSize: 14, color: 'white' }} />
                  </ListItemIcon>
                  <ListItemText 
                    primary="Click the lock/info icon in your browser's address bar"
                    primaryTypographyProps={{ fontSize: '0.75rem' }}
                  />
                </ListItem>
                <ListItem sx={{ p: 0 }}>
                  <ListItemIcon sx={{ minWidth: 24 }}>
                    <InfoIcon sx={{ fontSize: 14, color: 'white' }} />
                  </ListItemIcon>
                  <ListItemText 
                    primary="Select 'Allow' for notifications"
                    primaryTypographyProps={{ fontSize: '0.75rem' }}
                  />
                </ListItem>
                <ListItem sx={{ p: 0 }}>
                  <ListItemIcon sx={{ minWidth: 24 }}>
                    <InfoIcon sx={{ fontSize: 14, color: 'white' }} />
                  </ListItemIcon>
                  <ListItemText 
                    primary="Refresh the page"
                    primaryTypographyProps={{ fontSize: '0.75rem' }}
                  />
                </ListItem>
              </List>
            </Alert>
          ) : (
            <Button
              variant="contained"
              startIcon={<NotificationsIcon />}
              onClick={handleRequestPermission}
              disabled={!isConnected}
              sx={{ 
                bgcolor: 'rgba(255,255,255,0.2)',
                color: 'white',
                fontWeight: 600,
                '&:hover': {
                  bgcolor: 'rgba(255,255,255,0.3)'
                },
                '&:disabled': {
                  bgcolor: 'rgba(255,255,255,0.1)',
                  color: 'rgba(255,255,255,0.5)'
                }
              }}
            >
              Enable Notifications
            </Button>
          )}

          <Box sx={{ mt: 2 }}>
            <IconButton
              size="small"
              onClick={() => setExpanded(!expanded)}
              sx={{ color: 'white' }}
            >
              {expanded ? <ExpandLessIcon /> : <ExpandMoreIcon />}
            </IconButton>
            <Typography variant="caption" sx={{ ml: 1, opacity: 0.8 }}>
              Learn more about notifications
            </Typography>
          </Box>

          <Collapse in={expanded}>
            <Paper sx={{ 
              mt: 2, 
              p: 2, 
              bgcolor: 'rgba(255,255,255,0.1)',
              borderRadius: 1
            }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
                What you'll receive:
              </Typography>
              <List dense sx={{ p: 0 }}>
                <ListItem sx={{ p: 0 }}>
                  <ListItemIcon sx={{ minWidth: 32 }}>
                    <CheckCircleIcon sx={{ fontSize: 16, color: '#4caf50' }} />
                  </ListItemIcon>
                  <ListItemText 
                    primary="Order placed confirmation"
                    primaryTypographyProps={{ fontSize: '0.875rem' }}
                  />
                </ListItem>
                <ListItem sx={{ p: 0 }}>
                  <ListItemIcon sx={{ minWidth: 32 }}>
                    <CheckCircleIcon sx={{ fontSize: 16, color: '#4caf50' }} />
                  </ListItemIcon>
                  <ListItemText 
                    primary="Kitchen preparation updates"
                    primaryTypographyProps={{ fontSize: '0.875rem' }}
                  />
                </ListItem>
                <ListItem sx={{ p: 0 }}>
                  <ListItemIcon sx={{ minWidth: 32 }}>
                    <CheckCircleIcon sx={{ fontSize: 16, color: '#4caf50' }} />
                  </ListItemIcon>
                  <ListItemText 
                    primary="Order ready for pickup"
                    primaryTypographyProps={{ fontSize: '0.875rem' }}
                  />
                </ListItem>
                <ListItem sx={{ p: 0 }}>
                  <ListItemIcon sx={{ minWidth: 32 }}>
                    <CheckCircleIcon sx={{ fontSize: 16, color: '#4caf50' }} />
                  </ListItemIcon>
                  <ListItemText 
                    primary="Delivery status updates"
                    primaryTypographyProps={{ fontSize: '0.875rem' }}
                  />
                </ListItem>
                <ListItem sx={{ p: 0 }}>
                  <ListItemIcon sx={{ minWidth: 32 }}>
                    <CheckCircleIcon sx={{ fontSize: 16, color: '#4caf50' }} />
                  </ListItemIcon>
                  <ListItemText 
                    primary="Order delivered confirmation"
                    primaryTypographyProps={{ fontSize: '0.875rem' }}
                  />
                </ListItem>
              </List>
              
              <Divider sx={{ my: 2, borderColor: 'rgba(255,255,255,0.2)' }} />
              
              <Typography variant="caption" sx={{ opacity: 0.8 }}>
                💡 Notifications work even when you close the browser tab or minimize the window.
                Click on any notification to open the orders page.
              </Typography>
            </Paper>
          </Collapse>
        </CardContent>
      </Card>
    </Fade>
  );
};

export default NotificationPermission; 