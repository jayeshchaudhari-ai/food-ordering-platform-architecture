import React from 'react';
import { Box, Typography, Button, Paper } from '@mui/material';
import PrintIcon from '@mui/icons-material/Print';
import { API_BASE_URL } from '../../config';

const UnifiedQR = () => {
  // Replace this with your actual customer app domain in production
  // For now, assuming it runs on port 5174 or is deployed
  const customerAppUrl = 'https://new-regal-palace.netlify.app/room-order';
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(customerAppUrl)}`;

  const handlePrint = () => {
    window.print();
  };

  return (
    <Box sx={{ p: 3, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <Typography variant="h4" sx={{ mb: 4 }} className="no-print">
        Unified Room Ordering QR Code
      </Typography>

      <Paper 
        elevation={3} 
        sx={{ 
          p: 5, 
          display: 'flex', 
          flexDirection: 'column', 
          alignItems: 'center',
          backgroundColor: '#fff',
          '@media print': {
             boxShadow: 'none',
             width: '100%',
             height: '100vh',
             justifyContent: 'center'
          }
        }}
      >
        <Typography variant="h3" sx={{ mb: 2, fontWeight: 'bold' }}>
          New Regal Palace
        </Typography>
        <Typography variant="h6" sx={{ mb: 4 }}>
          Scan to Order Food from your Room
        </Typography>

        <img 
          src={qrCodeUrl} 
          alt="Unified QR Code" 
          style={{ width: '400px', height: '400px' }} 
        />

        <Typography variant="body1" sx={{ mt: 4, textAlign: 'center' }}>
          1. Open your phone camera <br />
          2. Scan the QR code <br />
          3. Enter your Mobile Number to Login <br />
          4. Place your order directly to your room!
        </Typography>
      </Paper>

      <Button 
        variant="contained" 
        color="primary" 
        size="large" 
        startIcon={<PrintIcon />}
        onClick={handlePrint}
        sx={{ mt: 4 }}
        className="no-print"
      >
        Print QR Code
      </Button>

      {/* Basic CSS to hide non-printable elements during printing */}
      <style>
        {`
          @media print {
            .no-print {
              display: none !important;
            }
            body {
              background: white;
            }
          }
        `}
      </style>
    </Box>
  );
};

export default UnifiedQR;
