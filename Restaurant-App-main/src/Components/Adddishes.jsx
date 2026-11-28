import api from '../utils/axiosConfig';
import React, { useState } from 'react';
import {
  Box,
  Button,
  TextField,
  Typography,
  MenuItem,
  Card,
  CardContent,
  Grid,
  IconButton,
  InputAdornment,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  useMediaQuery,
  useTheme,
  Fade,
  Chip,
  Stack,
  Switch,
  FormControlLabel,
  Divider,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  Paper,
  Container,
  InputLabel,
  Select,
  FormControl
} from '@mui/material';
import { blue, green, orange, red, grey } from '@mui/material/colors';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import PhotoCamera from '@mui/icons-material/PhotoCamera';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import DeleteIcon from '@mui/icons-material/Delete';
import GrassIcon from '@mui/icons-material/Grass';
import FastfoodIcon from '@mui/icons-material/Fastfood';
import EggIcon from '@mui/icons-material/Egg';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import CloseIcon from '@mui/icons-material/Close';
import RestaurantMenuIcon from '@mui/icons-material/RestaurantMenu';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import CollectionsIcon from '@mui/icons-material/Collections';
import axios from 'axios';
import { API_BASE_URL } from '../config';

const initialCategories = [
  'Starter',
  'Main Course',
  'Dessert',
  'Beverage',
  'Snacks',
  'Salad',
  'Soup',
];

const Adddishes = () => {
  const [dishImage, setdishImage] = useState(null);
  const [dishType, setDishType] = useState('');
  const [dishCategory, setDishCategory] = useState('');
  const [categories, setCategories] = useState(initialCategories);
  const [newCategory, setNewCategory] = useState('');
  const [openCatDialog, setOpenCatDialog] = useState(false);
  const [imagePreview, setImagePreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  // Variants and Addons state
  const [hasVariants, setHasVariants] = useState(false);
  const [hasAddons, setHasAddons] = useState(false);
  const [variants, setVariants] = useState([]);
  const [addons, setAddons] = useState([]);
  const [openVariantDialog, setOpenVariantDialog] = useState(false);
  const [openAddonDialog, setOpenAddonDialog] = useState(false);
  const [newVariant, setNewVariant] = useState({ name: '', price: '', diningPrice: '' });
  const [newAddon, setNewAddon] = useState({ name: '', price: '' });

  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const dishTypes = ['veg', 'nonveg', 'egg'];

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess(false);
    const formData = new FormData();
    formData.append('DishName', e.target.DishName.value);
    formData.append('DishDescription', e.target.DishDescription?.value || '');
    formData.append('DishType', dishType);
    formData.append('DishCategory', dishCategory);
    formData.append('DishPrice', e.target.DishPrice.value);
    if (e.target.DiningPrice.value) {
      formData.append('DiningPrice', e.target.DiningPrice.value);
    }
    if (dishImage) {
      formData.append('DishImage', dishImage);
    }

    // Add variants and addons
    if (hasVariants && variants.length > 0) {
      formData.append('variants', JSON.stringify(variants));
    }
    if (hasAddons && addons.length > 0) {
      formData.append('addons', JSON.stringify(addons));
    }

    try {
      const reqResult = await api.post(`${API_BASE_URL}/adddish`, formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      setSuccess(true);
      setLoading(false);
      setTimeout(() => window.location.reload(), 1200);
    } catch (error) {
      setError("Failed to add dish. Please try again.");
      setLoading(false);
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    setdishImage(file);
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setImagePreview(reader.result);
      reader.readAsDataURL(file);
    } else {
      setImagePreview(null);
    }
  };

  const handleAddCategory = () => {
    if (newCategory && !categories.includes(newCategory)) {
      setCategories([...categories, newCategory]);
      setDishCategory(newCategory);
    }
    setNewCategory('');
    setOpenCatDialog(false);
  };

  // Variants functions
  const handleAddVariant = () => {
    if (newVariant.name && newVariant.price) {
      setVariants([...variants, { 
        ...newVariant, 
        price: parseFloat(newVariant.price), 
        diningPrice: newVariant.diningPrice ? parseFloat(newVariant.diningPrice) : undefined,
        available: true 
      }]);
      setNewVariant({ name: '', price: '', diningPrice: '' });
      setOpenVariantDialog(false);
    }
  };

  const handleRemoveVariant = (index) => {
    setVariants(variants.filter((_, i) => i !== index));
  };

  const toggleVariantAvailability = (index) => {
    const updatedVariants = [...variants];
    updatedVariants[index].available = !updatedVariants[index].available;
    setVariants(updatedVariants);
  };

  // Addons functions
  const handleAddAddon = () => {
    if (newAddon.name && newAddon.price) {
      setAddons([...addons, { ...newAddon, price: parseFloat(newAddon.price), available: true }]);
      setNewAddon({ name: '', price: '' });
      setOpenAddonDialog(false);
    }
  };

  const handleRemoveAddon = (index) => {
    setAddons(addons.filter((_, i) => i !== index));
  };

  const toggleAddonAvailability = (index) => {
    const updatedAddons = [...addons];
    updatedAddons[index].available = !updatedAddons[index].available;
    setAddons(updatedAddons);
  };

  return (
    <Box sx={{
      minHeight: '100vh',
      bgcolor: '#f8f9fa',
      py: 4,
      px: { xs: 2, md: 4 }
    }}>
      <Container maxWidth="xl">
        <Typography variant="h4" sx={{ fontWeight: 800, color: '#1a1a1a', mb: 1, display: 'flex', alignItems: 'center', gap: 2 }}>
          <RestaurantMenuIcon fontSize="large" color="primary" />
          Add New Dish
        </Typography>
        <Typography variant="body1" color="text.secondary" sx={{ mb: 4, ml: 6 }}>
          Create a new item for your menu with details, pricing, and customization options.
        </Typography>

        <Box component="form" onSubmit={handleFormSubmit} autoComplete="off">
          <Grid container spacing={4}>
            {/* LEFT COLUMN: Main Info */}
            <Grid item xs={12} lg={8}>
              <Stack spacing={4}>
                {/* Basic Details Section */}
                <Paper elevation={0} sx={{ p: 3, borderRadius: 3, border: '1px solid rgba(0,0,0,0.05)', boxShadow: '0 4px 20px 0 rgba(0,0,0,0.02)' }}>
                  <Typography variant="h6" sx={{ fontWeight: 700, mb: 3, display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Box component="span" sx={{ width: 4, height: 24, bgcolor: 'primary.main', borderRadius: 1 }} />
                    Basic Information
                  </Typography>

                  <Grid container spacing={3}>
                    <Grid item xs={12}>
                      <TextField
                        variant="outlined"
                        label="Dish Name"
                        placeholder="e.g. Butter Chicken"
                        name="DishName"
                        required
                        fullWidth
                        InputProps={{
                          sx: { borderRadius: 2 }
                        }}
                      />
                    </Grid>
                    <Grid item xs={12}>
                      <TextField
                        variant="outlined"
                        label="Description"
                        placeholder="Describe the dish..."
                        name="DishDescription"
                        multiline
                        rows={3}
                        fullWidth
                        InputProps={{
                          sx: { borderRadius: 2 }
                        }}
                      />
                    </Grid>
                  </Grid>
                </Paper>

                {/* Pricing & Category Section */}
                <Paper elevation={0} sx={{ p: 3, borderRadius: 3, border: '1px solid rgba(0,0,0,0.05)', boxShadow: '0 4px 20px 0 rgba(0,0,0,0.02)' }}>
                  <Typography variant="h6" sx={{ fontWeight: 700, mb: 3, display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Box component="span" sx={{ width: 4, height: 24, bgcolor: 'secondary.main', borderRadius: 1 }} />
                    Pricing & Category
                  </Typography>

                  <Grid container spacing={3}>
                    <Grid item xs={12} sm={6} md={3}>
                      <TextField
                        label="Online Price"
                        placeholder="0.00"
                        type="number"
                        name="DishPrice"
                        required
                        fullWidth
                        InputProps={{
                          startAdornment: <InputAdornment position="start">₹</InputAdornment>,
                          sx: { borderRadius: 2 }
                        }}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                      <TextField
                        label="Dining Price"
                        placeholder="0.00"
                        type="number"
                        name="DiningPrice"
                        fullWidth
                        InputProps={{
                          startAdornment: <InputAdornment position="start">₹</InputAdornment>,
                          sx: { borderRadius: 2 }
                        }}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                      <FormControl fullWidth>
                        <InputLabel>Category</InputLabel>
                        <Select
                          label="Category"
                          value={dishCategory}
                          onChange={(e) => setDishCategory(e.target.value)}
                          required
                          sx={{ borderRadius: 2 }}
                          endAdornment={
                            <InputAdornment position="end" sx={{ mr: 2 }}>
                              <IconButton size="small" onClick={() => setOpenCatDialog(true)} sx={{ bgcolor: 'primary.light', color: 'primary.main', '&:hover': { bgcolor: 'primary.100' } }}>
                                <AddCircleOutlineIcon fontSize="small" />
                              </IconButton>
                            </InputAdornment>
                          }
                        >
                          {categories.map((cat) => (
                            <MenuItem key={cat} value={cat}>{cat}</MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                      <FormControl fullWidth>
                        <InputLabel>Dish Type</InputLabel>
                        <Select
                          label="Dish Type"
                          value={dishType}
                          onChange={(e) => setDishType(e.target.value)}
                          required
                          sx={{ borderRadius: 2 }}
                        >
                          {dishTypes.map((type) => (
                            <MenuItem key={type} value={type}>
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                {type === 'veg' && <GrassIcon sx={{ color: green[600] }} fontSize="small" />}
                                {type === 'nonveg' && <FastfoodIcon sx={{ color: red[600] }} fontSize="small" />}
                                {type === 'egg' && <EggIcon sx={{ color: orange[600] }} fontSize="small" />}
                                <Typography sx={{ textTransform: 'capitalize' }}>{type}</Typography>
                              </Box>
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </Grid>
                  </Grid>
                </Paper>

                {/* Customizations Section */}
                <Paper elevation={0} sx={{ p: 3, borderRadius: 3, border: '1px solid rgba(0,0,0,0.05)', boxShadow: '0 4px 20px 0 rgba(0,0,0,0.02)' }}>
                  <Typography variant="h6" sx={{ fontWeight: 700, mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Box component="span" sx={{ width: 4, height: 24, bgcolor: 'warning.main', borderRadius: 1 }} />
                    Customization
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                    Add variants (sizes) or optional addons (toppings).
                  </Typography>

                  <Grid container spacing={3}>
                    {/* Variants */}
                    <Grid item xs={12}>
                      <Box sx={{ bgcolor: '#fff', border: '1px solid #e0e0e0', borderRadius: 2, overflow: 'hidden' }}>
                        <Box sx={{ p: 2, bgcolor: '#f8f9fa', borderBottom: '1px solid #e0e0e0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <FormControlLabel
                            control={<Switch checked={hasVariants} onChange={(e) => setHasVariants(e.target.checked)} />}
                            label={<Typography fontWeight={600}>Enable Variants</Typography>}
                          />
                          <Button
                            startIcon={<AddCircleOutlineIcon />}
                            size="small"
                            onClick={() => setOpenVariantDialog(true)}
                            disabled={!hasVariants}
                            variant="contained"
                            sx={{ borderRadius: 2, textTransform: 'none' }}
                          >
                            Add Variant
                          </Button>
                        </Box>
                        {hasVariants && variants.length > 0 ? (
                          <List disablePadding>
                            {variants.map((variant, index) => (
                              <React.Fragment key={index}>
                                <ListItem>
                                  <ListItemText
                                    primary={variant.name}
                                    secondary={`Online: ₹${variant.price} ${variant.diningPrice ? `| Dining: ₹${variant.diningPrice}` : ''}`}
                                    primaryTypographyProps={{ fontWeight: 500 }}
                                  />
                                  <ListItemSecondaryAction>
                                    <Switch
                                      size="small"
                                      checked={variant.available}
                                      onChange={() => toggleVariantAvailability(index)}
                                      color="success"
                                    />
                                    <IconButton size="small" color="error" onClick={() => handleRemoveVariant(index)}>
                                      <DeleteIcon fontSize="small" />
                                    </IconButton>
                                  </ListItemSecondaryAction>
                                </ListItem>
                                {index < variants.length - 1 && <Divider />}
                              </React.Fragment>
                            ))}
                          </List>
                        ) : hasVariants && (
                          <Box sx={{ p: 3, textAlign: 'center', color: 'text.secondary' }}>
                            <Typography variant="body2">No variants added yet.</Typography>
                          </Box>
                        )}
                      </Box>
                    </Grid>

                    {/* Addons */}
                    <Grid item xs={12}>
                      <Box sx={{ bgcolor: '#fff', border: '1px solid #e0e0e0', borderRadius: 2, overflow: 'hidden' }}>
                        <Box sx={{ p: 2, bgcolor: '#f8f9fa', borderBottom: '1px solid #e0e0e0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <FormControlLabel
                            control={<Switch checked={hasAddons} onChange={(e) => setHasAddons(e.target.checked)} color="secondary" />}
                            label={<Typography fontWeight={600}>Enable Addons</Typography>}
                          />
                          <Button
                            startIcon={<AddCircleOutlineIcon />}
                            size="small"
                            onClick={() => setOpenAddonDialog(true)}
                            disabled={!hasAddons}
                            variant="contained"
                            color="secondary"
                            sx={{ borderRadius: 2, textTransform: 'none' }}
                          >
                            Add Addon
                          </Button>
                        </Box>
                        {hasAddons && addons.length > 0 ? (
                          <List disablePadding>
                            {addons.map((addon, index) => (
                              <React.Fragment key={index}>
                                <ListItem>
                                  <ListItemText
                                    primary={addon.name}
                                    secondary={`+₹${addon.price}`}
                                    primaryTypographyProps={{ fontWeight: 500 }}
                                  />
                                  <ListItemSecondaryAction>
                                    <Switch
                                      size="small"
                                      checked={addon.available}
                                      onChange={() => toggleAddonAvailability(index)}
                                      color="success"
                                    />
                                    <IconButton size="small" color="error" onClick={() => handleRemoveAddon(index)}>
                                      <DeleteIcon fontSize="small" />
                                    </IconButton>
                                  </ListItemSecondaryAction>
                                </ListItem>
                                {index < addons.length - 1 && <Divider />}
                              </React.Fragment>
                            ))}
                          </List>
                        ) : hasAddons && (
                          <Box sx={{ p: 3, textAlign: 'center', color: 'text.secondary' }}>
                            <Typography variant="body2">No addons added yet.</Typography>
                          </Box>
                        )}
                      </Box>
                    </Grid>
                  </Grid>
                </Paper>
              </Stack>
            </Grid>

            {/* RIGHT COLUMN: Media & Actions */}
            <Grid item xs={12} lg={4}>
              <Stack spacing={4} sx={{ position: 'sticky', top: 24 }}>
                {/* Image Upload */}
                <Paper elevation={0} sx={{ p: 3, borderRadius: 3, border: '1px solid rgba(0,0,0,0.05)', boxShadow: '0 4px 20px 0 rgba(0,0,0,0.02)' }}>
                  <Typography variant="h6" sx={{ fontWeight: 700, mb: 3, display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Box component="span" sx={{ width: 4, height: 24, bgcolor: 'info.main', borderRadius: 1 }} />
                    Dish Image
                  </Typography>

                  <Box
                    sx={{
                      width: '100%',
                      height: 250,
                      borderRadius: 3,
                      border: '2px dashed',
                      borderColor: dishImage ? 'primary.main' : 'grey.300',
                      bgcolor: dishImage ? 'transparent' : 'grey.50',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      position: 'relative',
                      overflow: 'hidden',
                      transition: 'all 0.2s',
                      '&:hover': {
                        bgcolor: 'grey.100',
                        borderColor: 'primary.light'
                      }
                    }}
                  >
                    {imagePreview ? (
                      <>
                        <img src={imagePreview} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        <IconButton
                          sx={{
                            position: 'absolute',
                            top: 8,
                            right: 8,
                            bgcolor: 'rgba(0,0,0,0.6)',
                            color: '#fff',
                            '&:hover': { bgcolor: 'rgba(0,0,0,0.8)' }
                          }}
                          onClick={(e) => {
                            e.preventDefault();
                            setdishImage(null);
                            setImagePreview(null);
                          }}
                        >
                          <CloseIcon fontSize="small" />
                        </IconButton>
                      </>
                    ) : (
                      <>
                        <CloudUploadIcon sx={{ fontSize: 48, color: 'text.secondary', mb: 2 }} />
                        <Typography variant="body1" fontWeight={600} color="text.secondary">
                          Upload Photo
                        </Typography>
                        <Typography variant="caption" color="text.disabled">
                          PNG, JPG up to 5MB
                        </Typography>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageChange}
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        width: '100%',
                        height: '100%',
                        opacity: 0,
                        cursor: 'pointer',
                        display: imagePreview ? 'none' : 'block'
                      }}
                    />
                  </Box>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 2, textAlign: 'center' }}>
                    Tip: Use a high-quality square image (500x500px)
                  </Typography>
                </Paper>

                {/* Submit Actions */}
                <Box>
                  <Button
                    type="submit"
                    variant="contained"
                    fullWidth
                    size="large"
                    disabled={loading}
                    startIcon={success ? <CheckCircleIcon /> : null}
                    sx={{
                      py: 2,
                      fontSize: '1.1rem',
                      fontWeight: 700,
                      borderRadius: 3,
                      boxShadow: '0 8px 25px rgba(25, 118, 210, 0.25)',
                      textTransform: 'none'
                    }}
                  >
                    {loading ? 'Publishing...' : success ? 'Dish Added!' : 'Publish Dish'}
                  </Button>
                  {error && (
                    <Fade in>
                      <Typography color="error" align="center" sx={{ mt: 2, fontSize: '0.9rem' }}>
                        {error}
                      </Typography>
                    </Fade>
                  )}
                  {success && (
                    <Fade in>
                      <Typography color="success.main" align="center" sx={{ mt: 2, fontSize: '0.9rem', fontWeight: 600 }}>
                        Dish published successfully!
                      </Typography>
                    </Fade>
                  )}
                </Box>
              </Stack>
            </Grid>
          </Grid>
        </Box>
      </Container>


      {/* --- DIALOGS --- */}

      {/* Category Dialog */}
      <Dialog open={openCatDialog} onClose={() => setOpenCatDialog(false)} PaperProps={{ sx: { borderRadius: 3 } }}>
        <DialogTitle sx={{ fontWeight: 700 }}>Add New Category</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Category Name"
            type="text"
            fullWidth
            variant="outlined"
            value={newCategory}
            onChange={e => setNewCategory(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') handleAddCategory(); }}
            InputProps={{ sx: { borderRadius: 2 } }}
          />
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setOpenCatDialog(false)} color="inherit" sx={{ borderRadius: 2 }}>Cancel</Button>
          <Button onClick={handleAddCategory} variant="contained" disabled={!newCategory.trim()} sx={{ borderRadius: 2 }}>Add Category</Button>
        </DialogActions>
      </Dialog>

      {/* Variant Dialog */}
      <Dialog open={openVariantDialog} onClose={() => setOpenVariantDialog(false)} PaperProps={{ sx: { borderRadius: 3, minWidth: 400 } }}>
        <DialogTitle sx={{ fontWeight: 700 }}>Add New Variant</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              autoFocus
              label="Variant Name"
              placeholder="e.g., Small, Medium"
              fullWidth
              value={newVariant.name}
              onChange={e => setNewVariant({ ...newVariant, name: e.target.value })}
              InputProps={{ sx: { borderRadius: 2 } }}
            />
            <TextField
              label="Online Price"
              placeholder="0.00"
              type="number"
              fullWidth
              value={newVariant.price}
              onChange={e => setNewVariant({ ...newVariant, price: e.target.value })}
              InputProps={{ startAdornment: <InputAdornment position="start">₹</InputAdornment>, sx: { borderRadius: 2 } }}
            />
            <TextField
              label="Dining Price (Optional)"
              placeholder="0.00"
              type="number"
              fullWidth
              value={newVariant.diningPrice}
              onChange={e => setNewVariant({ ...newVariant, diningPrice: e.target.value })}
              InputProps={{ startAdornment: <InputAdornment position="start">₹</InputAdornment>, sx: { borderRadius: 2 } }}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setOpenVariantDialog(false)} color="inherit" sx={{ borderRadius: 2 }}>Cancel</Button>
          <Button onClick={handleAddVariant} variant="contained" disabled={!newVariant.name || !newVariant.price} sx={{ borderRadius: 2 }}>Add Variant</Button>
        </DialogActions>
      </Dialog>

      {/* Addon Dialog */}
      <Dialog open={openAddonDialog} onClose={() => setOpenAddonDialog(false)} PaperProps={{ sx: { borderRadius: 3, minWidth: 400 } }}>
        <DialogTitle sx={{ fontWeight: 700 }}>Add New Addon</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              autoFocus
              label="Addon Name"
              placeholder="e.g., Extra Cheese"
              fullWidth
              value={newAddon.name}
              onChange={e => setNewAddon({ ...newAddon, name: e.target.value })}
              InputProps={{ sx: { borderRadius: 2 } }}
            />
            <TextField
              label="Price"
              placeholder="0.00"
              type="number"
              fullWidth
              value={newAddon.price}
              onChange={e => setNewAddon({ ...newAddon, price: e.target.value })}
              InputProps={{ startAdornment: <InputAdornment position="start">₹</InputAdornment>, sx: { borderRadius: 2 } }}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setOpenAddonDialog(false)} color="inherit" sx={{ borderRadius: 2 }}>Cancel</Button>
          <Button onClick={handleAddAddon} variant="contained" color="secondary" disabled={!newAddon.name || !newAddon.price} sx={{ borderRadius: 2 }}>Add Addon</Button>
        </DialogActions>
      </Dialog>

    </Box>
  );
};

export default Adddishes;