import React, { useState } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Grid,
  IconButton,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Divider,
  Chip,
  Alert,
  Snackbar
} from '@mui/material';
import {
  Phone as PhoneIcon,
  Email as EmailIcon,
  Language as WebsiteIcon,
  LocationOn as LocationIcon,
  AccessTime as TimeIcon,
  Close as CloseIcon,
  ContentCopy as CopyIcon,
  WhatsApp as WhatsAppIcon,
  Facebook as FacebookIcon,
  Instagram as InstagramIcon
} from '@mui/icons-material';
import { getRestaurantContact, getRestaurantAddress, getRestaurantHours, getFullRestaurantAddress } from '../utils/restaurantSettings';

const ContactUs = ({ open, onClose }) => {
  const [copiedText, setCopiedText] = useState('');
  const [showSnackbar, setShowSnackbar] = useState(false);

  const contact = getRestaurantContact();
  const address = getRestaurantAddress();
  const hours = getRestaurantHours();
  const fullAddress = getFullRestaurantAddress();

  const handleCopy = (text, label) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedText(label);
      setShowSnackbar(true);
    });
  };

  const handleSnackbarClose = () => {
    setShowSnackbar(false);
  };

  const getCurrentDayHours = () => {
    const now = new Date();
    const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const currentDay = days[now.getDay()];
    return hours[currentDay] || 'Closed';
  };

  const isCurrentlyOpen = () => {
    const now = new Date();
    const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const currentDay = days[now.getDay()];
    const todayHours = hours[currentDay];
    
    if (!todayHours) return false;

    try {
      const [openTime, closeTime] = todayHours.split(' - ');
      const currentTime = now.toLocaleTimeString('en-US', { 
        hour12: false, 
        hour: '2-digit', 
        minute: '2-digit' 
      });

      const convertTo24Hour = (timeStr) => {
        const [time, period] = timeStr.split(' ');
        let [hours, minutes] = time.split(':').map(Number);
        
        if (period === 'PM' && hours !== 12) hours += 12;
        if (period === 'AM' && hours === 12) hours = 0;
        
        return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
      };

      const open24 = convertTo24Hour(openTime);
      const close24 = convertTo24Hour(closeTime);
      
      return currentTime >= open24 && currentTime <= close24;
    } catch (error) {
      return false;
    }
  };

  return (
    <>
      <Dialog 
        open={open} 
        onClose={onClose}
        maxWidth="md"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 3,
            maxHeight: '90vh'
          }
        }}
      >
        <DialogTitle sx={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center',
          pb: 1
        }}>
          <Typography variant="h5" sx={{ fontWeight: 700, color: '#1976d2' }}>
            Contact Us
          </Typography>
          <IconButton onClick={onClose} size="small">
            <CloseIcon />
          </IconButton>
        </DialogTitle>

        <DialogContent sx={{ pt: 0 }}>
          <Grid container spacing={3}>
            {/* Contact Information */}
            <Grid item xs={12} md={6}>
              <Card sx={{ height: '100%', bgcolor: '#f8f9fa' }}>
                <CardContent>
                  <Typography variant="h6" sx={{ fontWeight: 600, mb: 2, color: '#1976d2' }}>
                    Get in Touch
                  </Typography>
                  
                  <List>
                    <ListItem sx={{ px: 0 }}>
                      <ListItemIcon>
                        <PhoneIcon sx={{ color: '#1976d2' }} />
                      </ListItemIcon>
                      <ListItemText
                        primary="Phone"
                        secondary={contact.phone}
                        primaryTypographyProps={{ fontWeight: 600 }}
                      />
                      <IconButton 
                        size="small" 
                        onClick={() => handleCopy(contact.phone, 'Phone number')}
                        sx={{ color: '#666' }}
                      >
                        <CopyIcon fontSize="small" />
                      </IconButton>
                    </ListItem>

                    <ListItem sx={{ px: 0 }}>
                      <ListItemIcon>
                        <EmailIcon sx={{ color: '#1976d2' }} />
                      </ListItemIcon>
                      <ListItemText
                        primary="Email"
                        secondary={contact.email}
                        primaryTypographyProps={{ fontWeight: 600 }}
                      />
                      <IconButton 
                        size="small" 
                        onClick={() => handleCopy(contact.email, 'Email address')}
                        sx={{ color: '#666' }}
                      >
                        <CopyIcon fontSize="small" />
                      </IconButton>
                    </ListItem>

                    <ListItem sx={{ px: 0 }}>
                      <ListItemIcon>
                        <WebsiteIcon sx={{ color: '#1976d2' }} />
                      </ListItemIcon>
                      <ListItemText
                        primary="Website"
                        secondary={contact.website}
                        primaryTypographyProps={{ fontWeight: 600 }}
                      />
                      <IconButton 
                        size="small" 
                        onClick={() => handleCopy(contact.website, 'Website')}
                        sx={{ color: '#666' }}
                      >
                        <CopyIcon fontSize="small" />
                      </IconButton>
                    </ListItem>
                  </List>

                  <Divider sx={{ my: 2 }} />

                  {/* Social Media */}
                  <Typography variant="h6" sx={{ fontWeight: 600, mb: 2, color: '#1976d2' }}>
                    Follow Us
                  </Typography>
                  
                  <Box sx={{ display: 'flex', gap: 1 }}>
                    <IconButton 
                      sx={{ 
                        bgcolor: '#25D366', 
                        color: 'white',
                        '&:hover': { bgcolor: '#128C7E' }
                      }}
                    >
                      <WhatsAppIcon />
                    </IconButton>
                    <IconButton 
                      sx={{ 
                        bgcolor: '#1877F2', 
                        color: 'white',
                        '&:hover': { bgcolor: '#166FE5' }
                      }}
                    >
                      <FacebookIcon />
                    </IconButton>
                    <IconButton 
                      sx={{ 
                        background: 'linear-gradient(45deg, #f09433 0%,#e6683c 25%,#dc2743 50%,#cc2366 75%,#bc1888 100%)', 
                        color: 'white',
                        '&:hover': { opacity: 0.8 }
                      }}
                    >
                      <InstagramIcon />
                    </IconButton>
                  </Box>
                </CardContent>
              </Card>
            </Grid>

            {/* Address & Hours */}
            <Grid item xs={12} md={6}>
              <Card sx={{ height: '100%', bgcolor: '#f8f9fa' }}>
                <CardContent>
                  <Typography variant="h6" sx={{ fontWeight: 600, mb: 2, color: '#1976d2' }}>
                    Visit Us
                  </Typography>

                  <Box sx={{ mb: 3 }}>
                    <Box sx={{ display: 'flex', alignItems: 'flex-start', mb: 2 }}>
                      <LocationIcon sx={{ color: '#1976d2', mr: 1, mt: 0.5 }} />
                      <Box sx={{ flex: 1 }}>
                        <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 0.5 }}>
                          Address
                        </Typography>
                        <Typography variant="body2" sx={{ color: '#666', mb: 1 }}>
                          {fullAddress}
                        </Typography>
                        <IconButton 
                          size="small" 
                          onClick={() => handleCopy(fullAddress, 'Address')}
                          sx={{ color: '#666' }}
                        >
                          <CopyIcon fontSize="small" />
                        </IconButton>
                      </Box>
                    </Box>
                  </Box>

                  <Divider sx={{ my: 2 }} />

                  <Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                      <TimeIcon sx={{ color: '#1976d2', mr: 1 }} />
                      <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                        Operating Hours
                      </Typography>
                    </Box>

                    <Box sx={{ mb: 2 }}>
                      <Typography variant="body2" sx={{ fontWeight: 600, mb: 1 }}>
                        Today's Hours:
                      </Typography>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Typography variant="body2" sx={{ color: '#666' }}>
                          {getCurrentDayHours()}
                        </Typography>
                        <Chip 
                          label={isCurrentlyOpen() ? 'Open Now' : 'Closed'} 
                          color={isCurrentlyOpen() ? 'success' : 'error'}
                          size="small"
                        />
                      </Box>
                    </Box>

                    <List dense>
                      {Object.entries(hours).map(([day, time]) => (
                        <ListItem key={day} sx={{ px: 0, py: 0.5 }}>
                          <ListItemText
                            primary={day.charAt(0).toUpperCase() + day.slice(1)}
                            secondary={time}
                            primaryTypographyProps={{ 
                              fontSize: '0.875rem', 
                              fontWeight: 500 
                            }}
                            secondaryTypographyProps={{ 
                              fontSize: '0.75rem',
                              color: '#666'
                            }}
                          />
                        </ListItem>
                      ))}
                    </List>
                  </Box>
                </CardContent>
              </Card>
            </Grid>

            {/* Quick Actions */}
            <Grid item xs={12}>
              <Card sx={{ bgcolor: '#e3f2fd' }}>
                <CardContent>
                  <Typography variant="h6" sx={{ fontWeight: 600, mb: 2, color: '#1976d2' }}>
                    Quick Actions
                  </Typography>
                  
                  <Grid container spacing={2}>
                    <Grid item xs={12} sm={6} md={3}>
                      <Button
                        fullWidth
                        variant="contained"
                        startIcon={<PhoneIcon />}
                        onClick={() => window.open(`tel:${contact.phone}`)}
                        sx={{ 
                          bgcolor: '#1976d2',
                          '&:hover': { bgcolor: '#1565c0' }
                        }}
                      >
                        Call Now
                      </Button>
                    </Grid>
                    
                    <Grid item xs={12} sm={6} md={3}>
                      <Button
                        fullWidth
                        variant="outlined"
                        startIcon={<WhatsAppIcon />}
                        onClick={() => window.open(`https://wa.me/${contact.phone.replace(/\D/g, '')}`)}
                        sx={{ 
                          borderColor: '#25D366',
                          color: '#25D366',
                          '&:hover': { 
                            borderColor: '#128C7E',
                            bgcolor: 'rgba(37, 211, 102, 0.1)'
                          }
                        }}
                      >
                        WhatsApp
                      </Button>
                    </Grid>
                    
                    <Grid item xs={12} sm={6} md={3}>
                      <Button
                        fullWidth
                        variant="outlined"
                        startIcon={<EmailIcon />}
                        onClick={() => window.open(`mailto:${contact.email}`)}
                        sx={{ 
                          borderColor: '#1976d2',
                          color: '#1976d2',
                          '&:hover': { 
                            borderColor: '#1565c0',
                            bgcolor: 'rgba(25, 118, 210, 0.1)'
                          }
                        }}
                      >
                        Email Us
                      </Button>
                    </Grid>
                    
                    <Grid item xs={12} sm={6} md={3}>
                      <Button
                        fullWidth
                        variant="outlined"
                        startIcon={<LocationIcon />}
                        onClick={() => {
                          const location = getRestaurantLocation();
                          window.open(`https://www.google.com/maps?q=${location.lat},${location.lng}`);
                        }}
                        sx={{ 
                          borderColor: '#1976d2',
                          color: '#1976d2',
                          '&:hover': { 
                            borderColor: '#1565c0',
                            bgcolor: 'rgba(25, 118, 210, 0.1)'
                          }
                        }}
                      >
                        Get Directions
                      </Button>
                    </Grid>
                  </Grid>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button onClick={onClose} variant="outlined">
            Close
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={showSnackbar}
        autoHideDuration={2000}
        onClose={handleSnackbarClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert 
          onClose={handleSnackbarClose} 
          severity="success" 
          sx={{ width: '100%' }}
        >
          {copiedText} copied to clipboard!
        </Alert>
      </Snackbar>
    </>
  );
};

export default ContactUs; 