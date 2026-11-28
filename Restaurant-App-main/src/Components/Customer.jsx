import api from '../utils/axiosConfig';
import {
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  Dialog,
  DialogActions,
  DialogTitle,
  Grid2,
  Typography,
  Avatar,
  Divider
} from '@mui/material';
import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../config';
import PersonIcon from '@mui/icons-material/Person';
import EmailIcon from '@mui/icons-material/Email';
import PhoneIcon from '@mui/icons-material/Phone';
import WcIcon from '@mui/icons-material/Wc';

const DEFAULT_AVATAR = 'https://ui-avatars.com/api/?name=Customer&background=random&size=128';

const Customer = () => {
  const [allCustomer, setAllCustomer] = useState([]);
  const [openBlockDialog, setOpenBlockDialog] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  const handleBlockOpen = (customer) => {
    setSelectedCustomer(customer);
    setOpenBlockDialog(true);
  };

  const handleBlockClose = () => {
    setOpenBlockDialog(false);
    setSelectedCustomer(null);
  };

  const handleBlockToggle = async (customerId, currentStatus) => {
    try {
      const reqBody = {
        _id: customerId,
        isBlock: !currentStatus
      };
      const result = await api.post(`${API_BASE_URL}/isblock`, reqBody);
      console.log(result);
      handleBlockClose();
      alert(`Customer ${!currentStatus ? 'blocked' : 'unblocked'} successfully!`);
      fetchCustomers(); // Refresh the list
    } catch (error) {
      console.error("Error blocking customer:", error);
      alert("Failed to block/unblock customer. Please try again.");
    }
  };

  const fetchCustomers = async () => {
    try {
      const result = await api.get(`${API_BASE_URL}/customer`);
      console.log("CUSTOMER", result.data);
      setAllCustomer(result.data);
    } catch (error) {
      console.error("Error fetching customers:", error);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  return (
    <>
      <Typography
        sx={{
          marginTop: 2,
          textAlign: 'center',
          fontWeight: 'bold',
          color: 'primary.main',
        }}
        variant="h4"
      >
        Customers
      </Typography>
      <Box sx={{ padding: 3 }}>
        <Grid2 container spacing={4} sx={{ background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)', borderRadius: 4, p: 2 }}>
          {allCustomer.map((customer, index) => (
            <Grid2 item xs={12} sm={6} md={4} lg={3} key={customer._id}>
              <Card
                sx={{
                  borderRadius: 4,
                  boxShadow: 6,
                  border: 2,
                  borderColor: customer.isBlock ? 'error.main' : 'primary.light',
                  overflow: 'hidden',
                  transition: 'transform 0.3s, box-shadow 0.3s',
                  background: 'linear-gradient(120deg, #fdfbfb 0%, #ebedee 100%)',
                  '&:hover': {
                    transform: 'scale(1.04)',
                    boxShadow: 12,
                    background: 'linear-gradient(120deg, #e0eafc 0%, #cfdef3 100%)',
                  },
                  position: 'relative',
                }}
              >
                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', pt: 3 }}>
                  <Avatar
                    src={customer.profilePhoto || `https://ui-avatars.com/api/?name=${encodeURIComponent(customer.CustomerName || 'Customer')}&background=random&size=128`}
                    alt={customer.CustomerName || 'Customer'}
                    sx={{ width: 72, height: 72, mb: 1, border: '3px solid', borderColor: customer.isBlock ? 'error.main' : 'primary.main', boxShadow: 2 }}
                  >
                    {!customer.profilePhoto && <PersonIcon fontSize="large" />}
                  </Avatar>
                  <Typography variant="h6" sx={{ color: 'primary.main', fontWeight: 'bold', letterSpacing: 1 }}>
                    {customer.CustomerName ? customer.CustomerName.toUpperCase() : 'N/A'}
                  </Typography>
                  <Typography variant="caption" sx={{ color: 'text.secondary', mb: 1 }}>
                    Customer #{index + 1}
                  </Typography>
                </Box>
                <Divider sx={{ my: 1 }} />
                <CardContent sx={{ pt: 0 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                    <PersonIcon sx={{ color: 'primary.light', mr: 1 }} />
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                      <b>ID:</b> {customer._id ? customer._id.toUpperCase() : 'N/A'}
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                    <PhoneIcon sx={{ color: 'success.main', mr: 1 }} />
                    <Typography variant="body2" sx={{ color: 'text.primary' }}>
                      <b>Contact:</b> {customer.CustomerMob || 'N/A'}
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                    <EmailIcon sx={{ color: 'info.main', mr: 1 }} />
                    <Typography variant="body2" sx={{ color: 'text.primary' }}>
                      <b>Email:</b> {customer.CustomerEmail || 'N/A'}
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                    <WcIcon sx={{ color: 'secondary.main', mr: 1 }} />
                    <Typography variant="body2" sx={{ color: 'text.primary' }}>
                      <b>Gender:</b> {customer.CustomerGender || 'N/A'}
                    </Typography>
                  </Box>
                </CardContent>
                <CardActions sx={{ justifyContent: 'center', pb: 2 }}>
                  <Button
                    variant="contained"
                    color={customer.isBlock ? 'success' : 'error'}
                    onClick={() => handleBlockOpen(customer)}
                    sx={{
                      fontWeight: 'bold',
                      borderRadius: 2,
                      px: 3,
                      boxShadow: 2,
                      background: customer.isBlock ? 'linear-gradient(90deg, #43e97b 0%, #38f9d7 100%)' : 'linear-gradient(90deg, #ff5858 0%, #f09819 100%)',
                    }}
                  >
                    {customer.isBlock ? 'Unblock' : 'Block'}
                  </Button>
                </CardActions>
                {customer.isBlock && (
                  <Box sx={{ position: 'absolute', top: 10, right: 10, bgcolor: 'error.main', color: 'white', px: 2, py: 0.5, borderRadius: 2, fontWeight: 'bold', fontSize: 12, letterSpacing: 1 }}>
                    BLOCKED
                  </Box>
                )}
              </Card>
            </Grid2>
          ))}
        </Grid2>
        <Dialog open={openBlockDialog} onClose={handleBlockClose}>
          <DialogTitle sx={{ color: 'primary.main' }}>Block Customer</DialogTitle>
          <Box sx={{ padding: 2 }}>
            
            {selectedCustomer && (
              <Typography variant="h6" sx={{ color: 'text.primary' }}>
              Are you sure you want to block <u>{selectedCustomer.CustomerName ? selectedCustomer.CustomerName.toUpperCase() : 'this customer'}?</u>
            </Typography>
            
            )}
          </Box>
          <DialogActions>
            <Button variant="contained" color="primary" onClick={() => handleBlockToggle(selectedCustomer._id, selectedCustomer.isBlock)}>
              Yes
            </Button>
            <Button variant="contained" color="error" onClick={handleBlockClose}>
              No
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    </>
  );
};

export default Customer;