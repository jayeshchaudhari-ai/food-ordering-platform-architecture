import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Box, Typography, Dialog, DialogTitle, DialogContent, DialogActions, Button, Link, IconButton, useTheme, useMediaQuery } from '@mui/material';
import CodeIcon from '@mui/icons-material/Code';
import PhoneIcon from '@mui/icons-material/Phone';
import EmailIcon from '@mui/icons-material/Email';
import LanguageIcon from '@mui/icons-material/Language';
import CloseIcon from '@mui/icons-material/Close';

const DeveloperCredit = () => {
  const [open, setOpen] = useState(false);
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'));
  const location = useLocation();

  const handleOpen = () => setOpen(true);
  const handleClose = () => setOpen(false);

  // Only show on specific pages
  const allowedPaths = ['/', '/login', '/events', '/orders', '/profile', '/dining-menu'];
  const currentPath = location.pathname.toLowerCase();
  
  if (!allowedPaths.includes(currentPath)) {
    return null;
  }

  return (
    <>
      <Box sx={{ 
        width: '100%', 
        textAlign: 'center', 
        pt: 2, 
        pb: { xs: 12, md: 4 }, // Add massive bottom padding to clear the fixed BottomNavBar
        bgcolor: '#f8fafc', 
        mt: 'auto',
        borderTop: '1px solid #e2e8f0',
        position: 'relative',
        zIndex: 10
      }}>
        <Button
          variant="outlined"
          color="primary"
          onClick={handleOpen}
          startIcon={<CodeIcon />}
          sx={{ 
            borderRadius: 8, 
            textTransform: 'none', 
            fontWeight: 600, 
            px: 3, 
            py: 0.8,
            borderColor: 'primary.light',
            bgcolor: 'white',
            boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
            '&:hover': {
              bgcolor: 'primary.50',
              borderColor: 'primary.main',
              transform: 'translateY(-2px)',
              boxShadow: '0 4px 12px rgba(25, 118, 210, 0.15)'
            },
            transition: 'all 0.2s ease-in-out'
          }}
        >
          App Developed by JC Technology
        </Button>
      </Box>

      <Dialog 
        open={open} 
        onClose={handleClose} 
        fullScreen={fullScreen} 
        maxWidth="sm" 
        fullWidth 
        PaperProps={{ 
          sx: { 
            borderRadius: fullScreen ? 0 : 4,
            backgroundImage: 'linear-gradient(to bottom right, #ffffff, #fcfcfc)' 
          } 
        }}
      >
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pb: 2, pt: 3, px: 3 }}>
          <Typography variant="h6" sx={{ fontWeight: 800, display: 'flex', alignItems: 'center', gap: 1.5, color: '#1a1a1a' }}>
            <Box sx={{ p: 1, bgcolor: 'primary.50', borderRadius: '50%', display: 'flex', color: 'primary.main' }}>
              <CodeIcon />
            </Box>
            JC Technology
          </Typography>
          <IconButton onClick={handleClose} size="small" sx={{ bgcolor: 'grey.100', '&:hover': { bgcolor: 'grey.200' } }}>
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers sx={{ px: { xs: 2, sm: 4 }, py: 3 }}>
          <Typography variant="h5" sx={{ fontWeight: 800, mb: 1.5, color: '#111', lineHeight: 1.3 }}>
            Build a customized app for your business
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mb: 4, lineHeight: 1.7, fontSize: '1.05rem' }}>
            Looking to take your business online? We specialize in creating high-performance, beautiful, and fully customized web and mobile and desktop applications tailored exactly to your needs.
          </Typography>

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.5, p: 2, bgcolor: '#f8fafc', borderRadius: 3, border: '1px solid #f1f5f9' }}>
              <Box sx={{ p: 1.5, bgcolor: '#eff6ff', borderRadius: 2, color: '#3b82f6', display: 'flex' }}>
                <PhoneIcon />
              </Box>
              <Box>
                <Typography variant="caption" sx={{ fontWeight: 700, color: '#64748b', letterSpacing: '1px' }}>CONTACT NAME</Typography>
                <Typography variant="body1" sx={{ fontWeight: 800, color: '#0f172a', mt: 0.5 }}>Jayesh Chaudhari</Typography>
              </Box>
            </Box>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.5, p: 2, bgcolor: '#f8fafc', borderRadius: 3, border: '1px solid #f1f5f9' }}>
              <Box sx={{ p: 1.5, bgcolor: '#f0fdf4', borderRadius: 2, color: '#22c55e', display: 'flex' }}>
                <PhoneIcon />
              </Box>
              <Box>
                <Typography variant="caption" sx={{ fontWeight: 700, color: '#64748b', letterSpacing: '1px' }}>CONTACT NO</Typography>
                <Link href="tel:+918308881445" underline="hover" sx={{ fontWeight: 800, color: '#0f172a', display: 'block', mt: 0.5 }}>+91 8308881445</Link>
              </Box>
            </Box>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.5, p: 2, bgcolor: '#f8fafc', borderRadius: 3, border: '1px solid #f1f5f9' }}>
              <Box sx={{ p: 1.5, bgcolor: '#fff7ed', borderRadius: 2, color: '#f97316', display: 'flex' }}>
                <EmailIcon />
              </Box>
              <Box>
                <Typography variant="caption" sx={{ fontWeight: 700, color: '#64748b', letterSpacing: '1px' }}>EMAIL</Typography>
                <Link href="mailto:support@jctechnology.in" underline="hover" sx={{ fontWeight: 800, color: '#0f172a', display: 'block', mt: 0.5 }}>support@jctechnology.in</Link>
              </Box>
            </Box>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.5, p: 2, bgcolor: '#f8fafc', borderRadius: 3, border: '1px solid #f1f5f9' }}>
              <Box sx={{ p: 1.5, bgcolor: '#faf5ff', borderRadius: 2, color: '#a855f7', display: 'flex' }}>
                <LanguageIcon />
              </Box>
              <Box>
                <Typography variant="caption" sx={{ fontWeight: 700, color: '#64748b', letterSpacing: '1px' }}>WEBSITE</Typography>
                <Link href="https://jctechnology.in" target="_blank" rel="noopener noreferrer" underline="hover" sx={{ fontWeight: 800, color: '#0f172a', display: 'block', mt: 0.5 }}>jctechnology.in</Link>
              </Box>
            </Box>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: { xs: 2, sm: 3 }, bgcolor: '#f8fafc' }}>
          <Button variant="contained" onClick={handleClose} sx={{ borderRadius: 2, px: 4, py: 1, fontWeight: 700 }}>
            Got it
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default DeveloperCredit;
