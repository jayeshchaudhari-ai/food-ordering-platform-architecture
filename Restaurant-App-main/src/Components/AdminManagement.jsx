import React, { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  Typography,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  IconButton,
  Alert,
  CircularProgress,
  Switch,
  FormControlLabel,
  Checkbox,
  FormGroup
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Visibility as ViewIcon,
  AdminPanelSettings as AdminIcon,
  VpnKey as KeyIcon
} from '@mui/icons-material';
import api from '../utils/axiosConfig';

const AdminManagement = () => {
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openDialog, setOpenDialog] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState(null);
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    role: 'admin',
    permissions: ['dashboard', 'orders', 'dishes', 'customers', 'reviews', 'banners', 'charges', 'promocodes']
  });
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [resetFormData, setResetFormData] = useState({
    username: '',
    password: '',
    confirmPassword: ''
  });

  const currentAdmin = JSON.parse(localStorage.getItem('adminData') || '{}');
  const isSuperAdmin = currentAdmin.role === 'super_admin';

  const availablePermissions = [
    'dashboard',
    'orders',
    'dishes',
    'customers',
    'reviews',
    'banners',
    'charges',
    'promocodes',
    'riders',
    'settings'
  ];

  const roles = [
    { value: 'admin', label: 'Admin' },
    { value: 'manager', label: 'Manager' }
  ];

  // Get admin token
  // Removed getAuthToken as it is handled by axios interceptor

  // Fetch all admins
  const fetchAdmins = async () => {
    try {
      setLoading(true);
      const response = await api.get('/admin/all');

      if (response.data.success) {
        setAdmins(response.data.data);
      } else {
        setError(response.data.message || 'Failed to fetch admins');
      }
    } catch (error) {
      console.error('Error fetching admins:', error);
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isSuperAdmin) {
      fetchAdmins();
    }
  }, [isSuperAdmin]);

  // Handle form input changes
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Handle permission changes
  const handlePermissionChange = (permission) => {
    setFormData(prev => ({
      ...prev,
      permissions: prev.permissions.includes(permission)
        ? prev.permissions.filter(p => p !== permission)
        : [...prev.permissions, permission]
    }));
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      username: '',
      email: '',
      password: '',
      role: 'admin',
      permissions: ['dashboard', 'orders', 'dishes', 'customers', 'reviews', 'banners', 'charges', 'promocodes']
    });
    setEditingAdmin(null);
  };

  // Open dialog for creating/editing admin
  const handleOpenDialog = (admin = null) => {
    if (admin) {
      setEditingAdmin(admin);
      setFormData({
        username: admin.username,
        email: admin.email,
        password: '',
        role: admin.role,
        permissions: admin.permissions || []
      });
    } else {
      resetForm();
    }
    setOpenDialog(true);
  };

  // Close dialog
  const handleCloseDialog = () => {
    setOpenDialog(false);
    resetForm();
  };

  // Submit form
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const url = editingAdmin
        ? `/admin/update/${editingAdmin._id}`
        : `/admin/register`;

      const method = editingAdmin ? 'put' : 'post';

      const response = await api[method](url, formData);

      if (response.data.success) {
        handleCloseDialog();
        fetchAdmins(); // Refresh the list
        setError('');
      } else {
        setError(response.data.message || 'Operation failed');
      }
    } catch (error) {
      console.error('Error saving admin:', error);
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Toggle admin status
  const toggleAdminStatus = async (adminId, currentStatus) => {
    try {
      const response = await api.put(`/admin/toggle-status/${adminId}`, { isActive: !currentStatus });

      if (response.data.success) {
        fetchAdmins(); // Refresh the list
      } else {
        setError(response.data.message || 'Failed to update status');
      }
    } catch (error) {
      console.error('Error updating admin status:', error);
      setError('Network error. Please try again.');
    }
  };

  // Delete admin
  const handleDeleteAdmin = async (adminId) => {
    if (!window.confirm('Are you sure you want to delete this admin?')) {
      return;
    }

    try {
      const response = await api.delete(`/admin/delete/${adminId}`);

      if (response.data.success) {
        fetchAdmins(); // Refresh the list
      } else {
        setError(response.data.message || 'Failed to delete admin');
      }
    } catch (error) {
      console.error('Error deleting admin:', error);
      setError('Network error. Please try again.');
    }
  };

  // Handle Reset Credentials Dialog
  const handleOpenResetDialog = (admin) => {
    setEditingAdmin(admin);
    setResetFormData({
      username: admin.username,
      password: '',
      confirmPassword: ''
    });
    setResetDialogOpen(true);
  };

  const handleCloseResetDialog = () => {
    setResetDialogOpen(false);
    setEditingAdmin(null);
    setResetFormData({
      username: '',
      password: '',
      confirmPassword: ''
    });
  };

  const handleResetInputChange = (e) => {
    const { name, value } = e.target;
    setResetFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    if (resetFormData.password !== resetFormData.confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await api.put(`/admin/update/${editingAdmin._id}`, {
        username: resetFormData.username,
        password: resetFormData.password
      });

      if (response.data.success) {
        handleCloseResetDialog();
        fetchAdmins();
        alert("Credentials updated successfully");
      } else {
        setError(response.data.message || 'Failed to update credentials');
      }
    } catch (error) {
      console.error('Error updating credentials:', error);
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (!isSuperAdmin) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">
          Access denied. Only super admins can manage admin accounts.
        </Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3, mt: 2 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" component="h1" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <AdminIcon color="primary" />
          Admin Management
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => handleOpenDialog()}
        >
          Add Admin
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      <Paper sx={{ width: '100%', overflow: 'hidden' }}>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Username</TableCell>
                <TableCell>Email</TableCell>
                <TableCell>Role</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Permissions</TableCell>
                <TableCell>Last Login</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} align="center">
                    <CircularProgress />
                  </TableCell>
                </TableRow>
              ) : admins.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} align="center">
                    No admins found
                  </TableCell>
                </TableRow>
              ) : (
                admins.map((admin) => (
                  <TableRow key={admin._id}>
                    <TableCell>{admin.username}</TableCell>
                    <TableCell>{admin.email}</TableCell>
                    <TableCell>
                      <Chip
                        label={admin.role}
                        color={admin.role === 'super_admin' ? 'error' : 'primary'}
                        size="small"
                      />
                    </TableCell>
                    <TableCell>
                      <Switch
                        checked={admin.isActive}
                        onChange={() => toggleAdminStatus(admin._id, admin.isActive)}
                        disabled={admin.role === 'super_admin'}
                      />
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                        {admin.permissions?.slice(0, 3).map((permission) => (
                          <Chip key={permission} label={permission} size="small" variant="outlined" />
                        ))}
                        {admin.permissions?.length > 3 && (
                          <Chip label={`+${admin.permissions.length - 3}`} size="small" />
                        )}
                      </Box>
                    </TableCell>
                    <TableCell>
                      {admin.lastLogin
                        ? new Date(admin.lastLogin).toLocaleDateString()
                        : 'Never'
                      }
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', gap: 1 }}>
                        <IconButton
                          size="small"
                          onClick={() => handleOpenDialog(admin)}
                          disabled={admin.role === 'super_admin'}
                        >
                          <EditIcon />
                        </IconButton>
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => handleDeleteAdmin(admin._id)}
                          disabled={admin.role === 'super_admin'}
                        >
                          <DeleteIcon />
                        </IconButton>
                        <IconButton
                          size="small"
                          color="warning"
                          onClick={() => handleOpenResetDialog(admin)}
                          title="Reset Credentials"
                        >
                          <KeyIcon />
                        </IconButton>
                      </Box>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* Add/Edit Admin Dialog */}
      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="md" fullWidth>
        <DialogTitle>
          {editingAdmin ? 'Edit Admin' : 'Add New Admin'}
        </DialogTitle>
        <DialogContent>
          <Box component="form" onSubmit={handleSubmit} sx={{ mt: 2 }}>
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2, mb: 3 }}>
              <TextField
                fullWidth
                label="Username"
                name="username"
                value={formData.username}
                onChange={handleInputChange}
                required
                disabled={!!editingAdmin}
              />
              <TextField
                fullWidth
                label="Email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleInputChange}
                required
                disabled={!!editingAdmin}
              />
            </Box>

            <TextField
              fullWidth
              label="Password"
              name="password"
              type="password"
              value={formData.password}
              onChange={handleInputChange}
              required={!editingAdmin}
              helperText={editingAdmin ? "Leave blank to keep current password" : ""}
              sx={{ mb: 3 }}
            />

            <FormControl fullWidth sx={{ mb: 3 }}>
              <InputLabel>Role</InputLabel>
              <Select
                name="role"
                value={formData.role}
                onChange={handleInputChange}
                label="Role"
              >
                {roles.map((role) => (
                  <MenuItem key={role.value} value={role.value}>
                    {role.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <Typography variant="h6" sx={{ mb: 2 }}>
              Permissions
            </Typography>
            <FormGroup sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 1 }}>
              {availablePermissions.map((permission) => (
                <FormControlLabel
                  key={permission}
                  control={
                    <Checkbox
                      checked={formData.permissions.includes(permission)}
                      onChange={() => handlePermissionChange(permission)}
                    />
                  }
                  label={permission.charAt(0).toUpperCase() + permission.slice(1)}
                />
              ))}
            </FormGroup>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Cancel</Button>
          <Button
            onClick={handleSubmit}
            variant="contained"
            disabled={loading}
          >
            {loading ? <CircularProgress size={20} /> : (editingAdmin ? 'Update' : 'Create')}
          </Button>
        </DialogActions>
      </Dialog>
      {/* Reset Credentials Dialog */}
      <Dialog open={resetDialogOpen} onClose={handleCloseResetDialog} maxWidth="sm" fullWidth>
        <DialogTitle>Reset Credentials for {editingAdmin?.username}</DialogTitle>
        <DialogContent>
          <Box component="form" onSubmit={handleResetSubmit} sx={{ mt: 2 }}>
            <TextField
              fullWidth
              label="New Username"
              name="username"
              value={resetFormData.username}
              onChange={handleResetInputChange}
              required
              sx={{ mb: 3 }}
            />
            <TextField
              fullWidth
              label="New Password"
              name="password"
              type="password"
              value={resetFormData.password}
              onChange={handleResetInputChange}
              required
              sx={{ mb: 3 }}
            />
            <TextField
              fullWidth
              label="Confirm New Password"
              name="confirmPassword"
              type="password"
              value={resetFormData.confirmPassword}
              onChange={handleResetInputChange}
              required
              sx={{ mb: 3 }}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseResetDialog}>Cancel</Button>
          <Button
            onClick={handleResetSubmit}
            variant="contained"
            color="warning"
            disabled={loading}
          >
            {loading ? <CircularProgress size={20} /> : 'Update Credentials'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box >
  );
};

export default AdminManagement; 