import api from '../utils/axiosConfig';
import React, { useState, useEffect, useRef } from 'react';
import {
  Box,
  Button,
  Typography,
  Card,
  CardMedia,
  CardContent,
  CardActions,
  Grid,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Switch,
  FormControlLabel,
  Snackbar,
  Alert,
  Paper,
  Chip,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import AddPhotoAlternateIcon from '@mui/icons-material/AddPhotoAlternate';
import CropIcon from '@mui/icons-material/Crop';
import AspectRatioIcon from '@mui/icons-material/AspectRatio';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { DateTimePicker } from '@mui/x-date-pickers/DateTimePicker';
import ReactCrop from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';
import axios from '../utils/axiosConfig';
import { API_BASE_URL } from '../config';

// Constants
const UPLOADS_URL = `${API_BASE_URL}/uploads`;
const PLACEHOLDER_IMAGE = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjIyNSIgdmlld0JveD0iMCAwIDQwMCAyMjUiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSI0MDAiIGhlaWdodD0iMjI1IiBmaWxsPSIjRjVGNUY1Ii8+CjxwYXRoIGQ9Ik0yMDAgMTEyLjVMMTYwIDgwSDEwMFYxNDVIMzAwVjgwSDI0MEwyMDAgMTEyLjVaIiBmaWxsPSIjQ0NDIi8+Cjx0ZXh0IHg9IjIwMCIgeT0iMTgwIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSIjOTk5IiBmb250LWZhbWlseT0iQXJpYWwiIGZvbnQtc2l6ZT0iMTQiPkJhbm5lciBJbWFnZTwvdGV4dD4KPC9zdmc+';

const Banners = () => {
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedFile, setSelectedFile] = useState(null);
  const [openDialog, setOpenDialog] = useState(false);
  const [openCropDialog, setOpenCropDialog] = useState(false);
  const [editingBanner, setEditingBanner] = useState(null);
  const [crop, setCrop] = useState({
    unit: '%',
    width: 100,
    height: 56.25, // 16:9 aspect ratio (9/16 * 100)
    x: 0,
    y: 0,
  });
  const [imageSrc, setImageSrc] = useState('');
  const [croppedImage, setCroppedImage] = useState(null);
  const imgRef = useRef(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    startDate: new Date(),
    endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
    displayOrder: 0,
    isActive: true,
  });
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });

  // Helper function to get image URL
  const getImageUrl = (imageName) => {
    if (!imageName) return PLACEHOLDER_IMAGE;
    const imageUrl = `${UPLOADS_URL}/${imageName}`;
    return imageUrl;
  };

  useEffect(() => {
    fetchBanners();
  }, []);

  const fetchBanners = async () => {
    try {
      setLoading(true);
      const response = await api.get(`${API_BASE_URL}/banners`);
      setBanners(response.data);
    } catch (error) {
      console.error('Error fetching banners:', error);
      showSnackbar('Error fetching banners', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (event) => {
    const file = event.target.files[0];
    if (file) {
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onload = () => {
        setImageSrc(reader.result);
        setOpenCropDialog(true);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCropComplete = (crop) => {
    setCrop(crop);
  };

  const handleCropSave = () => {
    if (imgRef.current && crop.width && crop.height) {
      const canvas = document.createElement('canvas');
      const scaleX = imgRef.current.naturalWidth / imgRef.current.width;
      const scaleY = imgRef.current.naturalHeight / imgRef.current.height;

      canvas.width = crop.width * scaleX;
      canvas.height = crop.height * scaleY;

      const ctx = canvas.getContext('2d');

      ctx.drawImage(
        imgRef.current,
        crop.x * scaleX,
        crop.y * scaleY,
        crop.width * scaleX,
        crop.height * scaleY,
        0,
        0,
        crop.width * scaleX,
        crop.height * scaleY
      );

      canvas.toBlob((blob) => {
        if (blob) {
          const croppedFile = new File([blob], selectedFile.name, {
            type: selectedFile.type,
            lastModified: Date.now(),
          });
          setSelectedFile(croppedFile);
          setCroppedImage(URL.createObjectURL(blob));
        }
      }, selectedFile.type);
    }
    setOpenCropDialog(false);
  };

  const handleInputChange = (field) => (event) => {
    setFormData({ ...formData, [field]: event.target.value });
  };

  const handleDateChange = (field) => (date) => {
    setFormData({ ...formData, [field]: date });
  };

  const handleSwitchChange = (event) => {
    setFormData({ ...formData, isActive: event.target.checked });
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      startDate: new Date(),
      endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
      displayOrder: 0,
      isActive: true,
    });
    setSelectedFile(null);
    setCroppedImage(null);
    setImageSrc('');
    setEditingBanner(null);
  };

  const showSnackbar = (message, severity = 'success') => {
    setSnackbar({ open: true, message, severity });
  };

  const handleCloseSnackbar = () => {
    setSnackbar({ ...snackbar, open: false });
  };

  const handleSubmit = async () => {
    try {
      if (!selectedFile && !editingBanner) {
        showSnackbar('Please select an image', 'error');
        return;
      }

      // Title is no longer mandatory
      // if (!formData.title) {
      //   showSnackbar('Title is required', 'error');
      //   return;
      // }

      if (!formData.startDate || !formData.endDate) {
        showSnackbar('Start and end dates are required', 'error');
        return;
      }

      const data = new FormData();
      if (selectedFile) {
        data.append('banner', selectedFile);
      }

      // Convert dates to ISO strings
      const formDataToSend = {
        ...formData,
        startDate: formData.startDate.toISOString(),
        endDate: formData.endDate.toISOString()
      };

      Object.keys(formDataToSend).forEach(key => {
        data.append(key, formDataToSend[key]);
      });

      if (editingBanner) {
        await api.put(`${API_BASE_URL}/banners/${editingBanner._id}`, data, {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        });
        showSnackbar('Banner updated successfully');
      } else {
        await api.post(`${API_BASE_URL}/banners`, data, {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        });
        showSnackbar('Banner added successfully');
      }

      fetchBanners();
      setOpenDialog(false);
      resetForm();
    } catch (error) {
      console.error('Error saving banner:', error);
      showSnackbar(
        error.response?.data?.message ||
        'Error saving banner. Please check console for details.',
        'error'
      );
    }
  };

  const handleEdit = (banner) => {
    setEditingBanner(banner);
    setFormData({
      title: banner.title,
      description: banner.description || '',
      startDate: new Date(banner.startDate),
      endDate: new Date(banner.endDate),
      displayOrder: banner.displayOrder,
      isActive: banner.isActive,
    });
    setOpenDialog(true);
  };

  const handleDelete = async (bannerId) => {
    try {
      await api.delete(`${API_BASE_URL}/banners/${bannerId}`);
      showSnackbar('Banner deleted successfully');
      fetchBanners();
    } catch (error) {
      showSnackbar('Error deleting banner', 'error');
    }
  };

  return (
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      <Box sx={{ p: { xs: 2, sm: 3 }, bgcolor: '#f7fafd', minHeight: '100vh' }}>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={4} flexWrap="wrap" gap={2}>
          <Typography variant="h4" sx={{ fontWeight: 700, color: 'primary.main' }}>
            Manage Banners
          </Typography>
          <Button
            variant="contained"
            color="primary"
            startIcon={<AddPhotoAlternateIcon />}
            onClick={() => {
              resetForm();
              setOpenDialog(true);
            }}
            sx={{
              borderRadius: 2,
              fontWeight: 600,
              px: 3,
              marginTop: 10,
              py: 1
            }}
          >
            Add New Banner
          </Button>
        </Box>

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '200px' }}>
            <Typography variant="h6" color="text.secondary">
              Loading banners...
            </Typography>
          </Box>
        ) : banners.length === 0 ? (
          <Box sx={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            minHeight: '200px',
            bgcolor: '#fafafa',
            borderRadius: 3,
            p: 4
          }}>
            <Typography variant="h6" color="text.secondary" sx={{ mb: 2 }}>
              No banners found
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center' }}>
              Create your first banner to get started
            </Typography>
          </Box>
        ) : (
          <Grid container spacing={3}>
            {banners.map((banner) => (
              <Grid item xs={12} sm={6} md={4} key={banner._id}>
                <Card sx={{
                  borderRadius: 3,
                  boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
                  transition: 'all 0.3s ease',
                  '&:hover': {
                    transform: 'translateY(-4px)',
                    boxShadow: '0 8px 32px rgba(0,0,0,0.12)'
                  }
                }}>
                  <Box sx={{ position: 'relative' }}>
                    <CardMedia
                      component="img"
                      height="200"
                      image={getImageUrl(banner.image)}
                      alt={banner.title || 'Banner'}
                      sx={{
                        objectFit: 'cover',
                        aspectRatio: '16/9'
                      }}
                      onError={(e) => {
                        e.target.src = PLACEHOLDER_IMAGE;
                      }}
                    />
                    <Chip
                      label={banner.isActive ? 'Active' : 'Inactive'}
                      color={banner.isActive ? 'success' : 'error'}
                      size="small"
                      sx={{
                        position: 'absolute',
                        top: 8,
                        right: 8,
                        fontWeight: 600
                      }}
                    />
                  </Box>
                  <CardContent sx={{ p: 2.5 }}>
                    <Typography variant="h6" gutterBottom sx={{ fontWeight: 700, color: '#333' }}>
                      {banner.title}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                      {banner.description}
                    </Typography>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Typography variant="body2" color="text.secondary">
                        Order: {banner.displayOrder}
                      </Typography>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        <AspectRatioIcon sx={{ fontSize: 16, color: 'primary.main' }} />
                        <Typography variant="caption" color="primary.main" sx={{ fontWeight: 600 }}>
                          16:9
                        </Typography>
                      </Box>
                    </Box>
                  </CardContent>
                  <CardActions sx={{ p: 2, pt: 0, justifyContent: 'space-between' }}>
                    <IconButton
                      color="primary"
                      onClick={() => handleEdit(banner)}
                      sx={{
                        bgcolor: 'primary.light',
                        color: 'white',
                        '&:hover': { bgcolor: 'primary.main' }
                      }}
                    >
                      <EditIcon />
                    </IconButton>
                    <IconButton
                      color="error"
                      onClick={() => handleDelete(banner._id)}
                      sx={{
                        bgcolor: 'error.light',
                        color: 'white',
                        '&:hover': { bgcolor: 'error.main' }
                      }}
                    >
                      <DeleteIcon />
                    </IconButton>
                  </CardActions>
                </Card>
              </Grid>
            ))}
          </Grid>
        )}

        {/* Banner Form Dialog */}
        <Dialog
          open={openDialog}
          onClose={() => setOpenDialog(false)}
          maxWidth="sm"
          fullWidth
          PaperProps={{
            sx: { borderRadius: 3 }
          }}
        >
          <DialogTitle sx={{
            fontWeight: 700,
            color: 'primary.main',
            borderBottom: '1px solid #eee',
            pb: 2
          }}>
            {editingBanner ? 'Edit Banner' : 'Add New Banner'}
          </DialogTitle>
          <DialogContent sx={{ pt: 3 }}>
            <Box display="flex" flexDirection="column" gap={3}>
              <TextField
                label="Title"
                fullWidth
                value={formData.title}
                onChange={handleInputChange('title')}
                // required
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
              />
              <TextField
                label="Description"
                fullWidth
                multiline
                rows={3}
                value={formData.description}
                onChange={handleInputChange('description')}
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
              />
              <TextField
                label="Display Order"
                type="number"
                fullWidth
                value={formData.displayOrder}
                onChange={handleInputChange('displayOrder')}
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
              />
              <DateTimePicker
                label="Start Date"
                value={formData.startDate}
                onChange={handleDateChange('startDate')}
                renderInput={(params) => <TextField {...params} fullWidth sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }} />}
              />
              <DateTimePicker
                label="End Date"
                value={formData.endDate}
                onChange={handleDateChange('endDate')}
                renderInput={(params) => <TextField {...params} fullWidth sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }} />}
              />
              <FormControlLabel
                control={
                  <Switch
                    checked={formData.isActive}
                    onChange={handleSwitchChange}
                    color="primary"
                  />
                }
                label="Active"
              />

              {/* Image Upload Section */}
              <Box sx={{
                border: '2px dashed #ddd',
                borderRadius: 2,
                p: 3,
                textAlign: 'center',
                bgcolor: '#fafafa',
                transition: 'all 0.3s ease',
                '&:hover': {
                  borderColor: 'primary.main',
                  bgcolor: 'primary.light',
                  opacity: 0.1
                }
              }}>
                <input
                  accept="image/*"
                  style={{ display: 'none' }}
                  id="banner-upload"
                  type="file"
                  onChange={handleFileChange}
                />
                <label htmlFor="banner-upload">
                  <Button
                    variant="outlined"
                    component="span"
                    fullWidth
                    startIcon={<AddPhotoAlternateIcon />}
                    sx={{
                      borderRadius: 2,
                      py: 2,
                      borderStyle: 'dashed',
                      borderWidth: 2
                    }}
                  >
                    {selectedFile ? selectedFile.name : 'Select Banner Image (16:9 ratio recommended)'}
                  </Button>
                </label>
                {croppedImage && (
                  <Box sx={{ mt: 2 }}>
                    <Typography variant="caption" color="success.main" sx={{ fontWeight: 600 }}>
                      ✓ Image cropped to 16:9 ratio
                    </Typography>
                    <Box sx={{ mt: 1 }}>
                      <img
                        src={croppedImage}
                        alt="Cropped preview"
                        style={{
                          maxWidth: '100%',
                          height: 'auto',
                          borderRadius: 8,
                          maxHeight: 100
                        }}
                      />
                    </Box>
                  </Box>
                )}
              </Box>
            </Box>
          </DialogContent>
          <DialogActions sx={{ p: 3, pt: 0 }}>
            <Button
              onClick={() => setOpenDialog(false)}
              sx={{ borderRadius: 2, px: 3 }}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              variant="contained"
              color="primary"
              sx={{ borderRadius: 2, px: 3, fontWeight: 600 }}
            >
              {editingBanner ? 'Update' : 'Add'} Banner
            </Button>
          </DialogActions>
        </Dialog>

        {/* Crop Dialog */}
        <Dialog
          open={openCropDialog}
          onClose={() => setOpenCropDialog(false)}
          maxWidth="md"
          fullWidth
          PaperProps={{
            sx: { borderRadius: 3 }
          }}
        >
          <DialogTitle sx={{
            fontWeight: 700,
            color: 'primary.main',
            borderBottom: '1px solid #eee',
            pb: 2
          }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <CropIcon />
              Crop Image to 16:9 Ratio
            </Box>
          </DialogTitle>
          <DialogContent sx={{ pt: 3 }}>
            <Box sx={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 2
            }}>
              <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', mb: 2 }}>
                Drag to adjust the crop area. The image will be automatically cropped to 16:9 aspect ratio.
              </Typography>
              <Paper sx={{
                p: 2,
                bgcolor: '#f5f5f5',
                borderRadius: 2,
                maxWidth: '100%',
                overflow: 'hidden'
              }}>
                <ReactCrop
                  crop={crop}
                  onChange={handleCropComplete}
                  aspect={16 / 9}
                  minWidth={50}
                  minHeight={28}
                >
                  <img
                    ref={imgRef}
                    src={imageSrc}
                    alt="Crop preview"
                    style={{
                      maxWidth: '100%',
                      height: 'auto',
                      display: 'block'
                    }}
                  />
                </ReactCrop>
              </Paper>
            </Box>
          </DialogContent>
          <DialogActions sx={{ p: 3, pt: 0 }}>
            <Button
              onClick={() => setOpenCropDialog(false)}
              sx={{ borderRadius: 2, px: 3 }}
            >
              Cancel
            </Button>
            <Button
              onClick={handleCropSave}
              variant="contained"
              color="primary"
              startIcon={<CropIcon />}
              sx={{ borderRadius: 2, px: 3, fontWeight: 600 }}
            >
              Crop & Save
            </Button>
          </DialogActions>
        </Dialog>

        <Snackbar
          open={snackbar.open}
          autoHideDuration={6000}
          onClose={handleCloseSnackbar}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        >
          <Alert onClose={handleCloseSnackbar} severity={snackbar.severity}>
            {snackbar.message}
          </Alert>
        </Snackbar>
      </Box>
    </LocalizationProvider>
  );
};

export default Banners; 