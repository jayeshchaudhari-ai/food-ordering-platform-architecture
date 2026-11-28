import React from 'react';
import { Box, Typography, Container, Button, Stack, Grid, Card, Divider } from '@mui/material';
import PhoneIcon from '@mui/icons-material/Phone';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import CelebrationIcon from '@mui/icons-material/Celebration';
import RestaurantIcon from '@mui/icons-material/Restaurant';
import MusicNoteIcon from '@mui/icons-material/MusicNote';

import imgRooftop from '../assets/event_rooftop_party.png';
import imgFamilyDining from '../assets/event_family_dining.png';

const Events = () => {
  const handleCall = () => window.open(`tel:+919890248752`);
  const handleWhatsApp = () => window.open(`https://wa.me/919657221322?text=Hi, I would like to host an event at New Regal Palace.`);

  return (
    <Box sx={{ pb: 12, bgcolor: '#fafafa', minHeight: '100vh' }}>
      {/* Hero Section */}
      <Box sx={{
        position: 'relative',
        height: { xs: '60vh', md: '75vh' },
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundImage: `url(${imgRooftop})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundAttachment: { xs: 'scroll', md: 'fixed' },
        '&::before': {
          content: '""',
          position: 'absolute',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'linear-gradient(to bottom, rgba(0,0,0,0.3) 0%, rgba(10,10,10,0.9) 100%)',
          zIndex: 1
        }
      }}>
        <Container maxWidth="md" sx={{ position: 'relative', zIndex: 2, textAlign: 'center', color: '#fff' }}>
          <Box sx={{ 
            display: 'inline-flex', 
            p: 2, 
            borderRadius: '50%', 
            bgcolor: 'rgba(212, 175, 55, 0.15)', 
            backdropFilter: 'blur(8px)',
            mb: 3,
            border: '1px solid rgba(212, 175, 55, 0.3)'
          }}>
            <CelebrationIcon sx={{ fontSize: { xs: 40, md: 50 }, color: '#d4af37' }} />
          </Box>
          <Typography variant="h2" sx={{ 
            fontWeight: 900, 
            letterSpacing: '3px', 
            textTransform: 'uppercase',
            mb: 2,
            fontSize: { xs: '2.5rem', sm: '3.5rem', md: '4.5rem' },
            textShadow: '0px 4px 12px rgba(0,0,0,0.8)'
          }}>
            Coming Soon
          </Typography>
          <Typography variant="h5" sx={{ 
            fontWeight: 300, 
            color: '#f0f0f0',
            maxWidth: 700, 
            mx: 'auto',
            lineHeight: 1.7,
            fontSize: { xs: '1.1rem', md: '1.4rem' },
            textShadow: '0px 2px 4px rgba(0,0,0,0.5)'
          }}>
            We are meticulously crafting an unforgettable experience. Prepare to be amazed at New Regal Palace.
          </Typography>
        </Container>
      </Box>

      {/* Host Your Event Section */}
      <Container maxWidth="lg" sx={{ mt: { xs: -8, md: -12 }, position: 'relative', zIndex: 3 }}>
        <Card sx={{ 
          borderRadius: { xs: 4, md: 6 }, 
          boxShadow: '0 32px 64px rgba(0,0,0,0.1)',
          bgcolor: 'rgba(255, 255, 255, 0.98)',
          backdropFilter: 'blur(20px)',
          overflow: 'hidden',
          border: '1px solid rgba(255,255,255,0.8)'
        }}>
          <Grid container>
            {/* Image Side */}
            <Grid item xs={12} md={5} sx={{ position: 'relative' }}>
              <Box sx={{
                height: '100%',
                minHeight: { xs: 300, md: '100%' },
                backgroundImage: `url(${imgFamilyDining})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                position: 'relative',
                '&::after': {
                  content: '""',
                  position: 'absolute',
                  top: 0, right: 0, bottom: 0,
                  width: '30%',
                  background: {
                    xs: 'none',
                    md: 'linear-gradient(to right, rgba(255,255,255,0) 0%, rgba(255,255,255,1) 100%)'
                  }
                }
              }} />
            </Grid>
            
            {/* Content Side */}
            <Grid item xs={12} md={7}>
              <Box sx={{ p: { xs: 4, sm: 6, lg: 8 } }}>
                <Typography variant="overline" sx={{ 
                  color: '#d4af37', 
                  fontWeight: 800, 
                  letterSpacing: '3px', 
                  mb: 1, 
                  display: 'block' 
                }}>
                  Private Bookings
                </Typography>
                <Typography variant="h3" sx={{ 
                  fontWeight: 900, 
                  color: '#111', 
                  mb: 3, 
                  fontSize: { xs: '2.2rem', md: '3rem' },
                  letterSpacing: '-0.5px'
                }}>
                  Host Your Event With Us
                </Typography>
                <Typography variant="body1" sx={{ 
                  color: '#555', 
                  mb: 5, 
                  fontSize: '1.15rem', 
                  lineHeight: 1.8 
                }}>
                  Elevate your special moments. Whether it's a birthday celebration, an anniversary dinner, or an exclusive corporate gathering, our premium dining space and dedicated hospitality team ensure a flawless experience.
                </Typography>

                <Grid container spacing={4} sx={{ mb: 6 }}>
                  <Grid item xs={12} sm={6}>
                    <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2 }}>
                      <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: '#fbf8f1', color: '#d4af37', display: 'flex' }}>
                        <RestaurantIcon />
                      </Box>
                      <Box>
                        <Typography sx={{ fontWeight: 700, color: '#222', mb: 0.5 }}>Curated Menus</Typography>
                        <Typography variant="body2" sx={{ color: '#777', lineHeight: 1.6 }}>Customized culinary journeys for your guests.</Typography>
                      </Box>
                    </Box>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2 }}>
                      <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: '#fbf8f1', color: '#d4af37', display: 'flex' }}>
                        <MusicNoteIcon />
                      </Box>
                      <Box>
                        <Typography sx={{ fontWeight: 700, color: '#222', mb: 0.5 }}>Elegant Ambiance</Typography>
                        <Typography variant="body2" sx={{ color: '#777', lineHeight: 1.6 }}>A luxurious setting that demands attention.</Typography>
                      </Box>
                    </Box>
                  </Grid>
                </Grid>

                <Divider sx={{ mb: 5, borderColor: 'rgba(0,0,0,0.08)' }} />

                <Typography variant="subtitle1" sx={{ fontWeight: 800, mb: 3, color: '#111', textTransform: 'uppercase', letterSpacing: '1px' }}>
                  Reserve Your Date Today
                </Typography>
                
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2.5}>
                  <Button
                    variant="contained"
                    size="large"
                    startIcon={<WhatsAppIcon sx={{ fontSize: '1.3rem' }} />}
                    onClick={handleWhatsApp}
                    sx={{
                      bgcolor: '#25D366',
                      color: '#fff',
                      px: { xs: 3, sm: 4 },
                      py: 1.8,
                      borderRadius: 3,
                      fontWeight: 700,
                      textTransform: 'none',
                      fontSize: '1.05rem',
                      boxShadow: '0 12px 24px rgba(37, 211, 102, 0.25)',
                      '&:hover': {
                        bgcolor: '#128C7E',
                        transform: 'translateY(-3px)',
                        boxShadow: '0 16px 32px rgba(37, 211, 102, 0.35)',
                      },
                      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
                    }}
                  >
                    WhatsApp Us
                  </Button>
                  <Button
                    variant="outlined"
                    size="large"
                    startIcon={<PhoneIcon sx={{ fontSize: '1.3rem' }} />}
                    onClick={handleCall}
                    sx={{
                      borderColor: '#111',
                      color: '#111',
                      px: { xs: 3, sm: 4 },
                      py: 1.8,
                      borderRadius: 3,
                      fontWeight: 700,
                      textTransform: 'none',
                      fontSize: '1.05rem',
                      borderWidth: '2px',
                      '&:hover': {
                        borderWidth: '2px',
                        borderColor: '#d4af37',
                        color: '#d4af37',
                        bgcolor: '#fbf8f1',
                        transform: 'translateY(-3px)',
                      },
                      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
                    }}
                  >
                    Call Now
                  </Button>
                </Stack>
              </Box>
            </Grid>
          </Grid>
        </Card>
      </Container>
    </Box>
  );
};

export default Events;
