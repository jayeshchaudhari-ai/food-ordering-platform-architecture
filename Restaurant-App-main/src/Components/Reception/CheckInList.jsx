import React, { useState, useEffect } from 'react';
import { 
  Box, Typography, Button, Paper, Table, TableBody, TableCell, 
  TableContainer, TableHead, TableRow, Dialog, DialogTitle, 
  DialogContent, DialogActions, TextField, IconButton
} from '@mui/material';
import axios from 'axios';
import { toast } from 'react-toastify';
import { API_BASE_URL } from '../../config';
import DeleteIcon from '@mui/icons-material/Delete';

const CheckInList = () => {
  const [guests, setGuests] = useState([]);
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({
    customerName: '',
    mobileNumber: '',
    roomNumber: ''
  });

  const fetchGuests = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/room-guests/active`);
      if (response.data.success) {
        setGuests(response.data.guests);
      }
    } catch (error) {
      console.error('Error fetching guests:', error);
      toast.error('Failed to fetch active guests');
    }
  };

  useEffect(() => {
    fetchGuests();
  }, []);

  const handleOpen = () => setOpen(true);
  const handleClose = () => {
    setOpen(false);
    setFormData({ customerName: '', mobileNumber: '', roomNumber: '' });
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleCheckIn = async () => {
    try {
      const response = await axios.post(`${API_BASE_URL}/room-guests/check-in`, formData);
      if (response.data.success) {
        toast.success('Guest checked in successfully');
        handleClose();
        fetchGuests();
      }
    } catch (error) {
      console.error('Error checking in:', error);
      toast.error(error.response?.data?.message || 'Failed to check in guest');
    }
  };

  const handleCheckOut = async (id) => {
    if (window.confirm('Are you sure you want to check out this guest?')) {
      try {
        const response = await axios.put(`${API_BASE_URL}/room-guests/check-out/${id}`);
        if (response.data.success) {
          toast.success('Guest checked out successfully');
          fetchGuests();
        }
      } catch (error) {
        console.error('Error checking out:', error);
        toast.error('Failed to check out guest');
      }
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
        <Typography variant="h4">Reception: Active Guests</Typography>
        <Button variant="contained" color="primary" onClick={handleOpen}>
          Check-In New Guest
        </Button>
      </Box>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell><strong>Room Number</strong></TableCell>
              <TableCell><strong>Customer Name</strong></TableCell>
              <TableCell><strong>Mobile Number</strong></TableCell>
              <TableCell><strong>Check-In Time</strong></TableCell>
              <TableCell><strong>Actions</strong></TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {guests.map((guest) => (
              <TableRow key={guest._id}>
                <TableCell>{guest.roomNumber}</TableCell>
                <TableCell>{guest.customerName}</TableCell>
                <TableCell>{guest.mobileNumber}</TableCell>
                <TableCell>{new Date(guest.checkInTime).toLocaleString()}</TableCell>
                <TableCell>
                  <Button 
                    variant="outlined" 
                    color="error" 
                    size="small"
                    onClick={() => handleCheckOut(guest._id)}
                  >
                    Check-Out
                  </Button>
                </TableCell>
              </TableRow>
            ))}
            {guests.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} align="center">No active guests found</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={open} onClose={handleClose}>
        <DialogTitle>Check-In New Guest</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            name="roomNumber"
            label="Room Number"
            type="text"
            fullWidth
            variant="outlined"
            value={formData.roomNumber}
            onChange={handleChange}
            sx={{ mb: 2, mt: 1 }}
          />
          <TextField
            margin="dense"
            name="customerName"
            label="Customer Name"
            type="text"
            fullWidth
            variant="outlined"
            value={formData.customerName}
            onChange={handleChange}
            sx={{ mb: 2 }}
          />
          <TextField
            margin="dense"
            name="mobileNumber"
            label="Mobile Number"
            type="text"
            fullWidth
            variant="outlined"
            value={formData.mobileNumber}
            onChange={handleChange}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose}>Cancel</Button>
          <Button onClick={handleCheckIn} variant="contained" color="primary">Check-In</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default CheckInList;
