import {
  Box, Button, Card, CardActions, CardContent, CardMedia, Dialog, DialogActions, DialogContent, DialogTitle,
  Typography, TextField, Avatar, IconButton, Tooltip, Snackbar, Alert, CircularProgress, Chip, Grid,
  FormControl, InputLabel, Select, MenuItem, Switch, FormControlLabel, Paper, Divider, useTheme, useMediaQuery,
  Accordion, AccordionSummary, AccordionDetails, Fade, Tabs, Tab, List, ListItem, ListItemText, ListItemSecondaryAction, Stack,
  InputAdornment
} from '@mui/material';
import React, { useEffect, useState } from 'react';
import FiberManualRecordIcon from '@mui/icons-material/FiberManualRecord';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import DragIndicatorIcon from '@mui/icons-material/DragIndicator';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ViewListIcon from '@mui/icons-material/ViewList';
import ViewModuleIcon from '@mui/icons-material/ViewModule';
import FilterListIcon from '@mui/icons-material/FilterList';
import CategoryIcon from '@mui/icons-material/Category';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import AddPhotoAlternateIcon from '@mui/icons-material/AddPhotoAlternate';
import ImageIcon from '@mui/icons-material/Image';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import SearchIcon from '@mui/icons-material/Search';
import ClearIcon from '@mui/icons-material/Clear';
import api from '../utils/axiosConfig';
import ExcelImport from './ExcelImport';
import { API_BASE_URL } from '../config';

// Helper function to get the correct image URL
const getImageUrl = (imagePath) => {
  if (!imagePath) return null;

  // If it's already a full URL, return as is
  if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
    return imagePath;
  }

  // For relative paths, construct the full URL
  // Use the production API URL for images
  const baseUrl = 'https://food-app-api-1.onrender.com';
  return `${baseUrl}/uploads/${imagePath}`;
};

// Helper function to get fallback image URL (try different base URLs)
const getFallbackImageUrl = (imagePath) => {
  if (!imagePath) return null;

  // If it's already a full URL, return as is
  if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
    return imagePath;
  }

  // Try different base URLs
  const baseUrls = [
    'https://food-app-api-1.onrender.com',
    'http://localhost:5001',
    'https://your-backend-domain.com' // Add your actual backend domain if different
  ];

  return baseUrls.map(baseUrl => `${baseUrl}/uploads/${imagePath}`);
};

const Alldishes = () => {
  const [allDishes, setAllDishes] = useState([]);
  const [openDeleteDialog, setopenDeleteDialog] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState('cards'); // 'cards', 'list', or 'category'
  const [selectedCategory, setSelectedCategory] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selectedDish, setselectedDish] = useState(null);
  const [draggedItem, setDraggedItem] = useState(null);
  const [draggedCategory, setDraggedCategory] = useState(null);
  const [dragOverCategory, setDragOverCategory] = useState(null);
  const [openExcelImport, setOpenExcelImport] = useState(false);
  const [editFormData, setEditFormData] = useState({
    DishName: '',
    DishDescription: '',
    DishPrice: 0,
    DiningPrice: 0,
    DishCategory: '',
    DishType: 'veg',
    available: true,
    hasVariants: false,
    hasAddons: false,
    variants: [],
    addons: []
  });
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [showNewCategoryInput, setShowNewCategoryInput] = useState(false);
  const [newCategory, setNewCategory] = useState('');
  const [openCategoryManager, setOpenCategoryManager] = useState(false);
  const [failedImages, setFailedImages] = useState(new Set());
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success'
  });
  const [imageStats, setImageStats] = useState({
    total: 0,
    loaded: 0,
    failed: 0
  });

  // Variants and Addons state for edit dialog
  const [openVariantDialog, setOpenVariantDialog] = useState(false);
  const [openAddonDialog, setOpenAddonDialog] = useState(false);
  const [newVariant, setNewVariant] = useState({ name: '', price: '', diningPrice: '' });
  const [newAddon, setNewAddon] = useState({ name: '', price: '' });
  const [editingAddonIndex, setEditingAddonIndex] = useState(null);
  const [editingVariantIndex, setEditingVariantIndex] = useState(null);
  const [openBulkAddonDialog, setOpenBulkAddonDialog] = useState(false);
  const [bulkAddonData, setBulkAddonData] = useState({
    oldName: '',
    newName: '',
    selectedDishes: []
  });

  // Category management states
  const [openCategoryRenameDialog, setOpenCategoryRenameDialog] = useState(false);
  const [categoryRenameData, setCategoryRenameData] = useState({
    oldName: '',
    newName: ''
  });
  const [openSubcategoryDialog, setOpenSubcategoryDialog] = useState(false);
  const [subcategoryData, setSubcategoryData] = useState({
    category: '',
    subcategory: '',
    action: 'add' // 'add' or 'remove'
  });

  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const handleDeleteOpen = () => setopenDeleteDialog(true);
  const handleDeleteClose = () => setopenDeleteDialog(false);
  const handleUpdateOpen = () => setIsEditOpen(true);
  const handleUpdateClose = () => {
    setIsEditOpen(false);
    setSelectedImage(null);
    setImagePreview('');
    setShowNewCategoryInput(false);
    setNewCategory('');
    setOpenVariantDialog(false);
    setOpenAddonDialog(false);
    setNewVariant({ name: '', price: '', diningPrice: '' });
    setNewAddon({ name: '', price: '' });
    setEditingAddonIndex(null);
    setEditingVariantIndex(null);
    setEditFormData({
      DishName: '',
      DishDescription: '',
      DishPrice: 0,
    DiningPrice: 0,
      DishCategory: '',
      DishType: 'veg',
      available: true,
      hasVariants: false,
      hasAddons: false,
      variants: [],
      addons: []
    });
  };

  const handleExcelImportOpen = () => setOpenExcelImport(true);
  const handleExcelImportClose = () => setOpenExcelImport(false);

  const handleImportSuccess = () => {
    // Refresh the dishes list
    window.location.reload();
  };

  const deleteDishRequest = async () => {
    try {
      await api.delete("/deletedish", {
        data: { id: selectedDish._id }
      });

      setAllDishes(prev => prev.filter(dish => dish._id !== selectedDish._id));
      handleDeleteClose();
      setselectedDish(null);
      setSnackbar({
        open: true,
        message: 'Dish deleted successfully',
        severity: 'success'
      });
    } catch (error) {
      console.error('Error deleting dish:', error);
      setSnackbar({
        open: true,
        message: error.response?.data?.message || 'Error deleting dish',
        severity: 'error'
      });
    }
  };

  const handleImageChange = (event) => {
    const file = event.target.files[0];
    if (file) {
      setSelectedImage(file);
      const reader = new FileReader();
      reader.onload = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleImageError = (dishId) => {
    console.log(`Image failed to load for dish ${dishId}`);
    setFailedImages(prev => new Set(prev).add(dishId));
    setImageStats(prev => ({ ...prev, failed: prev.failed + 1 }));
  };

  const hasImageFailed = (dishId) => {
    return failedImages.has(dishId);
  };

  const clearFailedImages = () => {
    setFailedImages(new Set());
    setImageStats({ total: 0, loaded: 0, failed: 0 });
  };

  const handleImageLoad = () => {
    setImageStats(prev => ({ ...prev, loaded: prev.loaded + 1 }));
  };

  // Variants functions for edit dialog
  const handleAddVariant = () => {
    if (newVariant.name && newVariant.price) {
      if (editingVariantIndex !== null) {
        const updatedVariants = [...editFormData.variants];
        updatedVariants[editingVariantIndex] = {
          ...updatedVariants[editingVariantIndex],
          name: newVariant.name,
          price: parseFloat(newVariant.price),
          diningPrice: newVariant.diningPrice ? parseFloat(newVariant.diningPrice) : undefined
        };
        setEditFormData({
          ...editFormData,
          variants: updatedVariants
        });
      } else {
        setEditFormData({
          ...editFormData,
          variants: [...editFormData.variants, { 
            ...newVariant, 
            price: parseFloat(newVariant.price), 
            diningPrice: newVariant.diningPrice ? parseFloat(newVariant.diningPrice) : undefined,
            available: true 
          }],
          hasVariants: true
        });
      }
      setNewVariant({ name: '', price: '', diningPrice: '' });
      setOpenVariantDialog(false);
      setEditingVariantIndex(null);
    }
  };

  const handleEditVariant = (variant, index) => {
    setNewVariant({ 
      name: variant.name, 
      price: variant.price.toString(), 
      diningPrice: variant.diningPrice ? variant.diningPrice.toString() : '' 
    });
    setEditingVariantIndex(index);
    setOpenVariantDialog(true);
  };

  const handleRemoveVariant = (index) => {
    const updatedVariants = editFormData.variants.filter((_, i) => i !== index);
    setEditFormData({
      ...editFormData,
      variants: updatedVariants,
      hasVariants: updatedVariants.length > 0
    });
  };

  const toggleVariantAvailability = (index) => {
    const updatedVariants = [...editFormData.variants];
    updatedVariants[index].available = !updatedVariants[index].available;
    setEditFormData({
      ...editFormData,
      variants: updatedVariants
    });
  };

  // Addons functions for edit dialog
  const handleAddAddon = () => {
    if (newAddon.name && newAddon.price) {
      setEditFormData({
        ...editFormData,
        addons: [...editFormData.addons, { ...newAddon, price: parseFloat(newAddon.price), available: true }],
        hasAddons: true
      });
      setNewAddon({ name: '', price: '' });
      setOpenAddonDialog(false);
    }
  };

  const handleRemoveAddon = (index) => {
    const updatedAddons = editFormData.addons.filter((_, i) => i !== index);
    setEditFormData({
      ...editFormData,
      addons: updatedAddons,
      hasAddons: updatedAddons.length > 0
    });
  };

  const toggleAddonAvailability = (index) => {
    const updatedAddons = [...editFormData.addons];
    updatedAddons[index].available = !updatedAddons[index].available;
    setEditFormData({
      ...editFormData,
      addons: updatedAddons
    });
  };

  // Enhanced addon editing functions
  const handleEditAddon = (index) => {
    const addon = editFormData.addons[index];
    setNewAddon({ name: addon.name, price: addon.price.toString() });
    setOpenAddonDialog(true);
    // Mark this as editing mode
    setEditingAddonIndex(index);
  };

  const handleUpdateAddon = () => {
    if (newAddon.name && newAddon.price && editingAddonIndex !== null) {
      const updatedAddons = [...editFormData.addons];
      updatedAddons[editingAddonIndex] = {
        ...updatedAddons[editingAddonIndex],
        name: newAddon.name,
        price: parseFloat(newAddon.price)
      };
      setEditFormData({
        ...editFormData,
        addons: updatedAddons
      });
      setNewAddon({ name: '', price: '' });
      setOpenAddonDialog(false);
      setEditingAddonIndex(null);
    }
  };

  const handleCancelAddonEdit = () => {
    setNewAddon({ name: '', price: '' });
    setOpenAddonDialog(false);
    setEditingAddonIndex(null);
  };

  // Bulk addon editing functions
  const handleBulkAddonOpen = () => {
    // Get all unique addon names across all dishes
    const allAddonNames = new Set();
    allDishes.forEach(dish => {
      if (dish.addons && Array.isArray(dish.addons)) {
        dish.addons.forEach(addon => {
          if (addon.name) {
            allAddonNames.add(addon.name);
          }
        });
      }
    });

    setBulkAddonData({
      oldName: '',
      newName: '',
      selectedDishes: []
    });
    setOpenBulkAddonDialog(true);
  };

  const handleBulkAddonClose = () => {
    setOpenBulkAddonDialog(false);
    setBulkAddonData({
      oldName: '',
      newName: '',
      selectedDishes: []
    });
  };

  // Category rename functions
  const handleCategoryRenameOpen = () => {
    setCategoryRenameData({
      oldName: '',
      newName: ''
    });
    setOpenCategoryRenameDialog(true);
  };

  const handleCategoryRenameClose = () => {
    setOpenCategoryRenameDialog(false);
    setCategoryRenameData({
      oldName: '',
      newName: ''
    });
  };

  const handleCategoryRenameSubmit = async () => {
    if (!categoryRenameData.oldName || !categoryRenameData.newName) {
      setSnackbar({
        open: true,
        message: 'Please select a category and enter a new name',
        severity: 'error'
      });
      return;
    }

    if (categoryRenameData.oldName === categoryRenameData.newName) {
      setSnackbar({
        open: true,
        message: 'New name must be different from the current name',
        severity: 'warning'
      });
      return;
    }

    try {
      // Find all dishes that have this category
      const dishesToUpdate = allDishes.filter(dish => dish.DishCategory === categoryRenameData.oldName);

      if (dishesToUpdate.length === 0) {
        setSnackbar({
          open: true,
          message: 'No dishes found with this category',
          severity: 'warning'
        });
        return;
      }

      console.log(`Renaming category "${categoryRenameData.oldName}" to "${categoryRenameData.newName}" in ${dishesToUpdate.length} dishes`);

      // Update each dish's category
      const updateResults = [];
      for (const dish of dishesToUpdate) {
        try {
          const formData = new FormData();
          formData.append('id', dish._id);
          formData.append('DishName', dish.DishName);
          formData.append('DishDescription', dish.DishDescription || '');
          formData.append('DishPrice', dish.DishPrice.toString());
          formData.append('DishCategory', categoryRenameData.newName);
          formData.append('DishType', dish.DishType);
          formData.append('available', dish.available.toString());

          // Preserve existing variants and addons
          if (dish.variants && dish.variants.length > 0) {
            formData.append('variants', JSON.stringify(dish.variants));
            formData.append('hasVariants', true);
          }
          if (dish.addons && dish.addons.length > 0) {
            formData.append('addons', JSON.stringify(dish.addons));
            formData.append('hasAddons', true);
          }

          const response = await api.put("/updatedish", formData, {
            headers: {
              'Content-Type': 'multipart/form-data'
            },
            timeout: 30000
          });

          updateResults.push({ success: true, dish: dish.DishName });
        } catch (error) {
          console.error(`Error updating dish ${dish.DishName}:`, error);
          updateResults.push({
            success: false,
            dish: dish.DishName,
            error: error.response?.data?.message || error.message
          });
        }
      }

      // Count successes and failures
      const successful = updateResults.filter(r => r.success).length;
      const failed = updateResults.filter(r => !r.success).length;

      // Refresh the dishes list
      const result = await api.get("/dishes");
      const data = result.data?.data ?? result.data;
      const dishes = Array.isArray(data) ? data : [];
      setAllDishes(dishes);

      if (failed === 0) {
        setSnackbar({
          open: true,
          message: `Successfully renamed category "${categoryRenameData.oldName}" to "${categoryRenameData.newName}" in ${successful} dish(es)`,
          severity: 'success'
        });
      } else {
        setSnackbar({
          open: true,
          message: `Updated ${successful} dishes successfully, ${failed} failed. Check console for details.`,
          severity: 'warning'
        });
      }

      handleCategoryRenameClose();
    } catch (error) {
      console.error('Error in category rename:', error);
      setSnackbar({
        open: true,
        message: error.response?.data?.message || 'Error renaming category',
        severity: 'error'
      });
    }
  };

  // Subcategory functions
  const handleSubcategoryOpen = () => {
    setSubcategoryData({
      category: '',
      subcategory: '',
      action: 'add'
    });
    setOpenSubcategoryDialog(true);
  };

  const handleSubcategoryClose = () => {
    setOpenSubcategoryDialog(false);
    setSubcategoryData({
      category: '',
      subcategory: '',
      action: 'add'
    });
  };

  const handleSubcategorySubmit = async () => {
    if (!subcategoryData.category || !subcategoryData.subcategory) {
      setSnackbar({
        open: true,
        message: 'Please select a category and enter a subcategory name',
        severity: 'error'
      });
      return;
    }

    try {
      if (subcategoryData.action === 'add') {
        // Add subcategory to dishes in the selected category
        const dishesToUpdate = allDishes.filter(dish => dish.DishCategory === subcategoryData.category);

        if (dishesToUpdate.length === 0) {
          setSnackbar({
            open: true,
            message: 'No dishes found in this category',
            severity: 'warning'
          });
          return;
        }

        // Update dishes to include subcategory
        const updateResults = [];
        for (const dish of dishesToUpdate) {
          try {
            const formData = new FormData();
            formData.append('id', dish._id);
            formData.append('DishName', dish.DishName);
            formData.append('DishDescription', dish.DishDescription || '');
            formData.append('DishPrice', dish.DishPrice.toString());
            formData.append('DishCategory', dish.DishCategory);
            formData.append('DishSubcategory', subcategoryData.subcategory);
            formData.append('DishType', dish.DishType);
            formData.append('available', dish.available.toString());

            // Preserve existing variants and addons
            if (dish.variants && dish.variants.length > 0) {
              formData.append('variants', JSON.stringify(dish.variants));
              formData.append('hasVariants', true);
            }
            if (dish.addons && dish.addons.length > 0) {
              formData.append('addons', JSON.stringify(dish.addons));
              formData.append('hasAddons', true);
            }

            const response = await api.put("/updatedish", formData, {
              headers: {
                'Content-Type': 'multipart/form-data'
              },
              timeout: 30000
            });

            updateResults.push({ success: true, dish: dish.DishName });
          } catch (error) {
            console.error(`Error updating dish ${dish.DishName}:`, error);
            updateResults.push({
              success: false,
              dish: dish.DishName,
              error: error.response?.data?.message || error.message
            });
          }
        }

        const successful = updateResults.filter(r => r.success).length;
        const failed = updateResults.filter(r => !r.success).length;

        // Refresh the dishes list
        const result = await api.get("/dishes");
        const data = result.data?.data ?? result.data;
        const dishes = Array.isArray(data) ? data : [];
        setAllDishes(dishes);

        if (failed === 0) {
          setSnackbar({
            open: true,
            message: `Successfully added subcategory "${subcategoryData.subcategory}" to ${successful} dish(es) in "${subcategoryData.category}"`,
            severity: 'success'
          });
        } else {
          setSnackbar({
            open: true,
            message: `Updated ${successful} dishes successfully, ${failed} failed. Check console for details.`,
            severity: 'warning'
          });
        }
      } else {
        // Remove subcategory from dishes
        const dishesToUpdate = allDishes.filter(dish =>
          dish.DishCategory === subcategoryData.category &&
          dish.DishSubcategory === subcategoryData.subcategory
        );

        if (dishesToUpdate.length === 0) {
          setSnackbar({
            open: true,
            message: 'No dishes found with this subcategory',
            severity: 'warning'
          });
          return;
        }

        // Remove subcategory from dishes
        const updateResults = [];
        for (const dish of dishesToUpdate) {
          try {
            const formData = new FormData();
            formData.append('id', dish._id);
            formData.append('DishName', dish.DishName);
            formData.append('DishDescription', dish.DishDescription || '');
            formData.append('DishPrice', dish.DishPrice.toString());
            formData.append('DishCategory', dish.DishCategory);
            formData.append('DishSubcategory', ''); // Remove subcategory
            formData.append('DishType', dish.DishType);
            formData.append('available', dish.available.toString());

            // Preserve existing variants and addons
            if (dish.variants && dish.variants.length > 0) {
              formData.append('variants', JSON.stringify(dish.variants));
              formData.append('hasVariants', true);
            }
            if (dish.addons && dish.addons.length > 0) {
              formData.append('addons', JSON.stringify(dish.addons));
              formData.append('hasAddons', true);
            }

            const response = await api.put("/updatedish", formData, {
              headers: {
                'Content-Type': 'multipart/form-data'
              },
              timeout: 30000
            });

            updateResults.push({ success: true, dish: dish.DishName });
          } catch (error) {
            console.error(`Error updating dish ${dish.DishName}:`, error);
            updateResults.push({
              success: false,
              dish: dish.DishName,
              error: error.response?.data?.message || error.message
            });
          }
        }

        const successful = updateResults.filter(r => r.success).length;
        const failed = updateResults.filter(r => !r.success).length;

        // Refresh the dishes list
        const result = await api.get("/dishes");
        const data = result.data?.data ?? result.data;
        const dishes = Array.isArray(data) ? data : [];
        setAllDishes(dishes);

        if (failed === 0) {
          setSnackbar({
            open: true,
            message: `Successfully removed subcategory "${subcategoryData.subcategory}" from ${successful} dish(es)`,
            severity: 'success'
          });
        } else {
          setSnackbar({
            open: true,
            message: `Updated ${successful} dishes successfully, ${failed} failed. Check console for details.`,
            severity: 'warning'
          });
        }
      }

      handleSubcategoryClose();
    } catch (error) {
      console.error('Error in subcategory operation:', error);
      setSnackbar({
        open: true,
        message: error.response?.data?.message || 'Error managing subcategories',
        severity: 'error'
      });
    }
  };

  const getDishesWithAddon = (addonName) => {
    return allDishes.filter(dish =>
      dish.addons && Array.isArray(dish.addons) &&
      dish.addons.some(addon => addon.name === addonName)
    );
  };

  const handleBulkAddonSubmit = async () => {
    if (!bulkAddonData.oldName || !bulkAddonData.newName) {
      setSnackbar({
        open: true,
        message: 'Please select an addon name and enter a new name',
        severity: 'error'
      });
      return;
    }

    if (bulkAddonData.oldName === bulkAddonData.newName) {
      setSnackbar({
        open: true,
        message: 'New name must be different from the current name',
        severity: 'warning'
      });
      return;
    }

    try {
      // Find all dishes that have this addon
      const dishesToUpdate = getDishesWithAddon(bulkAddonData.oldName);

      if (dishesToUpdate.length === 0) {
        setSnackbar({
          open: true,
          message: 'No dishes found with this addon name',
          severity: 'warning'
        });
        return;
      }

      console.log(`Updating addon "${bulkAddonData.oldName}" to "${bulkAddonData.newName}" in ${dishesToUpdate.length} dishes`);

      // Update each dish's addons with better error handling
      const updateResults = [];
      for (const dish of dishesToUpdate) {
        try {
          const updatedAddons = dish.addons.map(addon =>
            addon.name === bulkAddonData.oldName
              ? { ...addon, name: bulkAddonData.newName }
              : addon
          );

          const formData = new FormData();
          formData.append('id', dish._id);
          formData.append('DishName', dish.DishName);
          formData.append('DishDescription', dish.DishDescription || '');
          formData.append('DishPrice', dish.DishPrice.toString());
          formData.append('DishCategory', dish.DishCategory || '');
          formData.append('DishType', dish.DishType);
          formData.append('available', dish.available.toString());
          formData.append('addons', JSON.stringify(updatedAddons));
          formData.append('hasAddons', updatedAddons.length > 0);

          // Preserve existing variants if any
          if (dish.variants && dish.variants.length > 0) {
            formData.append('variants', JSON.stringify(dish.variants));
            formData.append('hasVariants', true);
          }

          const response = await api.put("/updatedish", formData, {
            headers: {
              'Content-Type': 'multipart/form-data'
            },
            timeout: 30000
          });

          updateResults.push({ success: true, dish: dish.DishName });
        } catch (error) {
          console.error(`Error updating dish ${dish.DishName}:`, error);
          updateResults.push({
            success: false,
            dish: dish.DishName,
            error: error.response?.data?.message || error.message
          });
        }
      }

      // Count successes and failures
      const successful = updateResults.filter(r => r.success).length;
      const failed = updateResults.filter(r => !r.success).length;

      // Refresh the dishes list
      const result = await api.get("/dishes");
      const data = result.data?.data ?? result.data;
      const dishes = Array.isArray(data) ? data : [];
      setAllDishes(dishes);

      if (failed === 0) {
        setSnackbar({
          open: true,
          message: `Successfully renamed "${bulkAddonData.oldName}" to "${bulkAddonData.newName}" in ${successful} dish(es)`,
          severity: 'success'
        });
      } else {
        setSnackbar({
          open: true,
          message: `Updated ${successful} dishes successfully, ${failed} failed. Check console for details.`,
          severity: 'warning'
        });
      }

      handleBulkAddonClose();
    } catch (error) {
      console.error('Error in bulk addon update:', error);
      setSnackbar({
        open: true,
        message: error.response?.data?.message || 'Error updating addon names',
        severity: 'error'
      });
    }
  };

  // Debug function to log image URLs
  const logImageUrl = (imagePath, dishName) => {
    const url = getImageUrl(imagePath);
    // console.log(`Image URL for ${dishName}:`, url);
    return url;
  };

  // Debug function to test image URLs
  const testImageUrls = () => {
    // console.log('=== Testing Image URLs ===');
    allDishes.forEach(dish => {
      if (dish.DishImage) {
        const url = getImageUrl(dish.DishImage);
        console.log(`${dish.DishName}: ${url}`);
      }
    });
    // console.log('=== End Image URL Test ===');
  };

  // Test backend connectivity
  const testBackendConnectivity = async () => {
    try {
      // console.log('Testing backend connectivity...');
      const response = await fetch('https://food-app-api-1.onrender.com/api/dishes');
      console.log('Backend response status:', response.status);
      // console.log('Backend is accessible');
    } catch (error) {
      console.error('Backend connectivity test failed:', error);
    }
  };

  const handleEditSubmit = async () => {
    try {
      // Validate required fields
      if (!editFormData.DishName || !editFormData.DishPrice) {
        setSnackbar({
          open: true,
          message: 'Dish name and price are required',
          severity: 'error'
        });
        return;
      }

      const formData = new FormData();
      formData.append('id', selectedDish._id);
      formData.append('DishName', editFormData.DishName.trim());
      formData.append('DishDescription', editFormData.DishDescription || '');
      formData.append('DishPrice', editFormData.DishPrice.toString());
      if(editFormData.DiningPrice !== undefined) formData.append('DiningPrice', editFormData.DiningPrice.toString());
      formData.append('DishCategory', editFormData.DishCategory || '');
      formData.append('DishType', editFormData.DishType);
      formData.append('available', editFormData.available.toString());

      // Add variants and addons with proper validation
      if (editFormData.hasVariants && editFormData.variants && editFormData.variants.length > 0) {
        const validVariants = editFormData.variants.filter(variant =>
          variant.name && variant.name.trim() && !isNaN(variant.price)
        );
        if (validVariants.length > 0) {
          formData.append('variants', JSON.stringify(validVariants));
        }
      }

      if (editFormData.hasAddons && editFormData.addons && editFormData.addons.length > 0) {
        const validAddons = editFormData.addons.filter(addon =>
          addon.name && addon.name.trim() && !isNaN(addon.price)
        );
        if (validAddons.length > 0) {
          formData.append('addons', JSON.stringify(validAddons));
        }
      }

      if (selectedImage) {
        formData.append('DishImage', selectedImage);
      }

      console.log('Updating dish with data:', {
        id: selectedDish._id,
        DishName: editFormData.DishName,
        DishPrice: editFormData.DishPrice,
        hasVariants: editFormData.hasVariants,
        hasAddons: editFormData.hasAddons,
        variantsCount: editFormData.variants?.length || 0,
        addonsCount: editFormData.addons?.length || 0
      });

      const response = await api.put("/updatedish", formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        },
        timeout: 30000 // 30 second timeout
      });

      // console.log('Update response:', response.data);

      // Refresh the dishes list
      const result = await api.get("/dishes");
      const data = result.data?.data ?? result.data;
      const dishes = Array.isArray(data) ? data : [];
      setAllDishes(dishes);
      clearFailedImages(); // Clear failed images when dish is updated

      handleUpdateClose();
      setSnackbar({
        open: true,
        message: 'Dish updated successfully',
        severity: 'success'
      });
    } catch (error) {
      console.error('Error updating dish:', error);
      console.error('Error details:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
        statusText: error.response?.statusText
      });

      let errorMessage = 'Error updating dish';
      if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.response?.status === 404) {
        errorMessage = 'Dish not found';
      } else if (error.response?.status === 500) {
        errorMessage = 'Server error occurred';
      } else if (error.code === 'ECONNABORTED') {
        errorMessage = 'Request timed out. Please try again.';
      } else if (error.message) {
        errorMessage = error.message;
      }

      setSnackbar({
        open: true,
        message: errorMessage,
        severity: 'error'
      });
    }
  };

  // Handler to toggle availability
  const handleToggleAvailability = async (dish) => {
    try {
      await api.put('/updateavailability', {
        id: dish._id,
        available: !dish.available
      });

      setAllDishes(prev => prev.map(d =>
        d._id === dish._id
          ? { ...d, available: !d.available }
          : d
      ));

      setSnackbar({
        open: true,
        message: `Dish ${dish.available ? 'made unavailable' : 'made available'} successfully`,
        severity: 'success'
      });
    } catch (error) {
      console.error('Error updating availability:', error);
      setSnackbar({
        open: true,
        message: error.response?.data?.message || 'Error updating availability',
        severity: 'error'
      });
    }
  };

  // Drag and Drop handlers for items
  const handleDragStart = (e, item) => {
    setDraggedItem(item);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = async (e, targetItem) => {
    e.preventDefault();
    if (!draggedItem || draggedItem._id === targetItem._id) return;

    try {
      // Update order in backend (you'll need to implement this endpoint)
      await api.put('/updateitemorder', {
        draggedId: draggedItem._id,
        targetId: targetItem._id
      });

      // Update local state
      const items = [...allDishes];
      const draggedIndex = items.findIndex(item => item._id === draggedItem._id);
      const targetIndex = items.findIndex(item => item._id === targetItem._id);

      const [draggedItemData] = items.splice(draggedIndex, 1);
      items.splice(targetIndex, 0, draggedItemData);

      setAllDishes(items);
      setSnackbar({
        open: true,
        message: 'Item order updated successfully',
        severity: 'success'
      });
    } catch (error) {
      console.error('Error updating item order:', error);
      setSnackbar({
        open: true,
        message: 'Error updating item order',
        severity: 'error'
      });
    }
    setDraggedItem(null);
  };

  // Enhanced Drag and Drop handlers for categories
  const handleCategoryDragStart = (e, category) => {
    setDraggedCategory(category);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', category);
  };

  const handleCategoryDragOver = (e, category) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (draggedCategory && draggedCategory !== category) {
      setDragOverCategory(category);
    }
  };

  const handleCategoryDragLeave = (e) => {
    e.preventDefault();
    setDragOverCategory(null);
  };

  const handleCategoryDrop = async (e, targetCategory) => {
    e.preventDefault();
    if (!draggedCategory || draggedCategory === targetCategory) {
      setDragOverCategory(null);
      return;
    }

    try {
      // Get current category order
      const currentCategories = Object.keys(dishesByCategory).filter(cat => cat !== 'Uncategorized');
      const draggedIndex = currentCategories.indexOf(draggedCategory);
      const targetIndex = currentCategories.indexOf(targetCategory);

      // Create new category order
      const newCategories = [...currentCategories];
      newCategories.splice(draggedIndex, 1);
      newCategories.splice(targetIndex, 0, draggedCategory);

      // Update backend with new category order
      await api.put('/updatecategoryorder', {
        categoryOrder: newCategories
      });

      // Reorder dishes based on new category order
      const reorderedDishes = [];
      newCategories.forEach(category => {
        const categoryDishes = allDishes.filter(dish => dish.DishCategory === category);
        reorderedDishes.push(...categoryDishes);
      });

      // Add uncategorized dishes at the end
      const uncategorizedDishes = allDishes.filter(dish => !dish.DishCategory || dish.DishCategory === 'Uncategorized');
      reorderedDishes.push(...uncategorizedDishes);

      setAllDishes(reorderedDishes);
      setSnackbar({
        open: true,
        message: 'Category order updated successfully',
        severity: 'success'
      });
    } catch (error) {
      console.error('Error updating category order:', error);
      setSnackbar({
        open: true,
        message: 'Error updating category order',
        severity: 'error'
      });
    }
    setDraggedCategory(null);
    setDragOverCategory(null);
  };

  useEffect(() => {
    const fetchDishes = async () => {
      setLoading(true);
      try {
        const result = await api.get("/dishes");
        const data = result.data?.data ?? result.data;
        const dishes = Array.isArray(data) ? data : [];
        setAllDishes(dishes);

        // Initialize image stats
        const dishesWithImages = dishes.filter(dish => dish.DishImage);
        setImageStats({
          total: dishesWithImages.length,
          loaded: 0,
          failed: 0
        });

        clearFailedImages(); // Clear failed images when dishes are refreshed
      } catch (error) {
        console.error("Error fetching dishes:", error);
        setSnackbar({
          open: true,
          message: error.response?.data?.message || 'Error fetching dishes',
          severity: 'error'
        });
        setAllDishes([]);
      } finally {
        setLoading(false);
      }
    };

    fetchDishes();
  }, []);

  // Extract unique categories for filter
  const categories = ['All', ...Array.from(new Set(allDishes.map(d => d.DishCategory).filter(Boolean)))];

  // Filter dishes by search query and category
  const filteredDishes = allDishes.filter(dish => {
    const matchesSearch = searchQuery === '' ||
      dish.DishName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (dish.DishDescription && dish.DishDescription.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesCategory = categoryFilter === 'All' || dish.DishCategory === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  // Get unique categories for dropdown (excluding 'All')
  const uniqueCategories = Array.from(new Set(allDishes.map(d => d.DishCategory).filter(Boolean))).sort();

  // Group dishes by category for category-wise view (using filtered dishes)
  const dishesByCategory = filteredDishes.reduce((acc, dish) => {
    const category = dish.DishCategory || 'Uncategorized';
    if (!acc[category]) acc[category] = [];
    acc[category].push(dish);
    return acc;
  }, {});

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="80vh">
        <CircularProgress />
      </Box>
    );
  }

  const renderDishCard = (dish) => (
    <Card
      key={dish._id}
      draggable
      onDragStart={(e) => handleDragStart(e, dish)}
      onDragOver={handleDragOver}
      onDrop={(e) => handleDrop(e, dish)}
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        transition: 'all 0.3s ease',
        cursor: 'grab',
        opacity: draggedItem?._id === dish._id ? 0.5 : 1,
        transform: draggedItem?._id === dish._id ? 'scale(0.95)' : 'scale(1)',
        '&:hover': {
          transform: 'translateY(-4px)',
          boxShadow: 8,
        },
        '&:active': {
          cursor: 'grabbing',
        }
      }}
    >
      <Box sx={{ position: 'relative' }}>
        {dish.DishImage && !hasImageFailed(dish._id) ? (
          <CardMedia
            component="img"
            height="200"
            image={getImageUrl(dish.DishImage)}
            alt={dish.DishName}
            sx={{ objectFit: 'cover' }}
            onError={(e) => {
              console.log(`Image failed to load for dish ${dish.DishName}:`, dish.DishImage);
              console.log('Attempted URL:', getImageUrl(dish.DishImage));
              handleImageError(dish._id);
            }}
            onLoad={handleImageLoad}
          />
        ) : (
          <Box
            sx={{
              height: 200,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              bgcolor: 'grey.100',
              border: '2px dashed',
              borderColor: 'grey.300',
              color: 'grey.500'
            }}
          >
            <ImageIcon sx={{ fontSize: 48, mb: 1, opacity: 0.6 }} />
            <Typography variant="body2" sx={{ opacity: 0.6, textAlign: 'center' }}>
              No Image
            </Typography>
          </Box>
        )}
        <IconButton
          sx={{
            position: 'absolute',
            top: 8,
            left: 8,
            bgcolor: 'rgba(255,255,255,0.9)',
            '&:hover': { bgcolor: 'rgba(255,255,255,1)' }
          }}
          size="small"
        >
          <DragIndicatorIcon />
        </IconButton>
        <Chip
          label={dish.DishType}
          size="small"
          sx={{
            position: 'absolute',
            top: 8,
            right: 8,
            bgcolor: dish.DishType.toLowerCase() === 'veg' ? 'success.main' :
              dish.DishType.toLowerCase() === 'egg' ? 'warning.main' : 'error.main',
            color: 'white',
            fontWeight: 600
          }}
          icon={<FiberManualRecordIcon />}
        />
      </Box>

      <CardContent sx={{ flexGrow: 1, p: 2 }}>
        <Typography variant="h6" component="h2" sx={{ fontWeight: 700, mb: 1 }}>
          {dish.DishName}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          {dish.DishCategory}
          {dish.DishSubcategory && (
            <Chip
              label={dish.DishSubcategory}
              size="small"
              color="secondary"
              variant="outlined"
              sx={{ ml: 1, fontSize: '0.7rem' }}
            />
          )}
        </Typography>
        <Typography variant="h6" color="primary" sx={{ fontWeight: 800 }}>
          ₹{dish.DishPrice} (Online) / ₹{dish.DiningPrice || dish.DishPrice} (Dining)
        </Typography>
      </CardContent>

      <CardActions sx={{ p: 2, pt: 0, justifyContent: 'space-between' }}>
        <FormControlLabel
          control={
            <Switch
              checked={!!dish.available}
              onChange={() => handleToggleAvailability(dish)}
              color="success"
            />
          }
          label="Available"
          labelPlacement="start"
        />
        <Box>
          <Tooltip title="Edit Dish">
            <IconButton
              color="primary"
              onClick={() => {
                handleUpdateOpen();
                setselectedDish(dish);
                setEditFormData({
                  DishName: dish.DishName,
                  DishDescription: dish.DishDescription || "",
                  DishPrice: dish.DishPrice,
                    DiningPrice: dish.DiningPrice || "",
                  DishCategory: dish.DishCategory || "",
                  DishType: dish.DishType,
                  available: dish.available,
                  hasVariants: dish.hasVariants || false,
                  hasAddons: dish.hasAddons || false,
                  variants: dish.variants || [],
                  addons: dish.addons || []
                });
              }}
            >
              <EditIcon />
            </IconButton>
          </Tooltip>
          <Tooltip title="Delete">
            <IconButton
              color="error"
              onClick={() => {
                setselectedDish(dish);
                handleDeleteOpen();
              }}
            >
              <DeleteIcon />
            </IconButton>
          </Tooltip>
        </Box>
      </CardActions>
    </Card>
  );

  const renderListView = () => (
    <Box sx={{ mt: 3 }}>
      {filteredDishes.map((dish) => (
        <Card
          key={dish._id}
          draggable
          onDragStart={(e) => handleDragStart(e, dish)}
          onDragOver={handleDragOver}
          onDrop={(e) => handleDrop(e, dish)}
          sx={{
            mb: 2,
            display: 'flex',
            alignItems: 'center',
            p: 2,
            transition: 'all 0.3s ease',
            cursor: 'grab',
            opacity: draggedItem?._id === dish._id ? 0.5 : 1,
            '&:hover': {
              bgcolor: 'rgba(0,0,0,0.02)',
            }
          }}
        >
          <IconButton sx={{ mr: 2 }}>
            <DragIndicatorIcon />
          </IconButton>
          {dish.DishImage && !hasImageFailed(dish._id) ? (
            <Avatar
              src={getImageUrl(dish.DishImage)}
              alt={dish.DishName}
              variant="rounded"
              sx={{ width: 60, height: 60, mr: 2 }}
              onError={(e) => {
                console.log(`Image failed to load for dish ${dish.DishName}:`, dish.DishImage);
                console.log('Attempted URL:', getImageUrl(dish.DishImage));
                handleImageError(dish._id);
              }}
              onLoad={handleImageLoad}
            />
          ) : (
            <Avatar
              variant="rounded"
              sx={{
                width: 60,
                height: 60,
                mr: 2,
                bgcolor: 'grey.200',
                color: 'grey.500'
              }}
            >
              <ImageIcon />
            </Avatar>
          )}
          <Box sx={{ flexGrow: 1 }}>
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              {dish.DishName}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {dish.DishCategory}
              {dish.DishSubcategory && (
                <Chip
                  label={dish.DishSubcategory}
                  size="small"
                  color="secondary"
                  variant="outlined"
                  sx={{ ml: 1, fontSize: '0.7rem' }}
                />
              )}
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mr: 2 }}>
            <Chip
              label={dish.DishType}
              size="small"
              icon={<FiberManualRecordIcon />}
              color={dish.DishType.toLowerCase() === 'veg' ? 'success' :
                dish.DishType.toLowerCase() === 'egg' ? 'warning' : 'error'}
            />
            <Typography variant="h6" color="primary" sx={{ fontWeight: 700 }}>
              ₹{dish.DishPrice} (Online) / ₹{dish.DiningPrice || dish.DishPrice} (Dining)
            </Typography>
          </Box>
          <FormControlLabel
            control={
              <Switch
                checked={!!dish.available}
                onChange={() => handleToggleAvailability(dish)}
                color="success"
              />
            }
            label="Available"
            sx={{ mr: 2 }}
          />
          <Box>
            <Tooltip title="Edit Dish">
              <IconButton
                color="primary"
                onClick={() => {
                  handleUpdateOpen();
                  setselectedDish(dish);
                  setEditFormData({
                    DishName: dish.DishName,
                    DishDescription: dish.DishDescription || "",
                    DishPrice: dish.DishPrice,
                    DiningPrice: dish.DiningPrice || "",
                    DishCategory: dish.DishCategory || "",
                    DishType: dish.DishType,
                    available: dish.available,
                    hasVariants: dish.hasVariants || false,
                    hasAddons: dish.hasAddons || false,
                    variants: dish.variants || [],
                    addons: dish.addons || []
                  });
                }}
              >
                <EditIcon />
              </IconButton>
            </Tooltip>
            <Tooltip title="Delete">
              <IconButton
                color="error"
                onClick={() => {
                  setselectedDish(dish);
                  handleDeleteOpen();
                }}
              >
                <DeleteIcon />
              </IconButton>
            </Tooltip>
          </Box>
        </Card>
      ))}
    </Box>
  );

  const renderCategoryListView = () => (
    <Box sx={{ mt: 3 }}>
      <Paper sx={{ p: 2, mb: 3 }}>
        <Typography variant="h6" sx={{ mb: 2, fontWeight: 700, color: 'primary.main' }}>
          Category List (Drag to reorder)
        </Typography>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
          {Object.entries(dishesByCategory).map(([category, dishes], index) => (
            <Box
              key={category}
              draggable
              onDragStart={(e) => handleCategoryDragStart(e, category)}
              onDragOver={(e) => handleCategoryDragOver(e, category)}
              onDragLeave={handleCategoryDragLeave}
              onDrop={(e) => handleCategoryDrop(e, category)}
              sx={{
                display: 'flex',
                alignItems: 'center',
                p: 2,
                border: '1px solid',
                borderColor: dragOverCategory === category ? 'primary.main' : 'grey.300',
                borderRadius: 1,
                bgcolor: dragOverCategory === category ? 'primary.light' : 'background.paper',
                cursor: 'grab',
                transition: 'all 0.3s ease',
                opacity: draggedCategory === category ? 0.5 : 1,
                transform: draggedCategory === category ? 'scale(0.98)' : 'scale(1)',
                '&:hover': {
                  bgcolor: dragOverCategory === category ? 'primary.light' : 'grey.50',
                  borderColor: 'primary.main',
                },
                '&:active': {
                  cursor: 'grabbing',
                },
                position: 'relative',
                '&::before': dragOverCategory === category ? {
                  content: '""',
                  position: 'absolute',
                  top: -2,
                  left: -2,
                  right: -2,
                  bottom: -2,
                  border: '2px dashed',
                  borderColor: 'primary.main',
                  borderRadius: 1,
                  zIndex: -1
                } : {}
              }}
            >
              <IconButton
                size="small"
                sx={{
                  mr: 2,
                  cursor: 'grab',
                  '&:active': { cursor: 'grabbing' }
                }}
              >
                <DragIndicatorIcon />
              </IconButton>

              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexGrow: 1 }}>
                <CategoryIcon color="primary" />
                <Typography variant="body1" sx={{ fontWeight: 600 }}>
                  {category}
                </Typography>
                <Box sx={{ display: 'flex', gap: 1 }}>
                  <Chip
                    label={`${dishes.length} items`}
                    size="small"
                    color="primary"
                    variant="outlined"
                  />
                  {(() => {
                    const subcategories = new Set(dishes.filter(dish => dish.DishSubcategory).map(dish => dish.DishSubcategory));
                    return subcategories.size > 0 && (
                      <Chip
                        label={`${subcategories.size} subcat(s)`}
                        size="small"
                        color="secondary"
                        variant="outlined"
                      />
                    );
                  })()}
                </Box>
              </Box>

              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Typography variant="caption" color="text.secondary">
                  Position: {index + 1}
                </Typography>
              </Box>
            </Box>
          ))}
        </Box>
      </Paper>

      {/* Display dishes in the selected category */}
      {uniqueCategories[selectedCategory] && (
        <Box>
          <Typography variant="h5" sx={{ mb: 3, fontWeight: 700, color: 'primary.main' }}>
            {uniqueCategories[selectedCategory]} ({dishesByCategory[uniqueCategories[selectedCategory]]?.length || 0} items)
          </Typography>
          <Grid container spacing={3}>
            {dishesByCategory[uniqueCategories[selectedCategory]]?.map((dish) => (
              <Grid item xs={12} sm={6} md={4} lg={3} key={dish._id}>
                {renderDishCard(dish)}
              </Grid>
            ))}
          </Grid>
        </Box>
      )}
    </Box>
  );

  const renderCategoryTabsView = () => (
    <Box sx={{ mt: 3 }}>
      <Paper
        sx={{
          mb: 3,
          position: 'relative',
          '&::before': dragOverCategory ? {
            content: '""',
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            bgcolor: 'primary.main',
            opacity: 0.1,
            zIndex: 1,
            borderRadius: 1
          } : {}
        }}
      >
        <Tabs
          value={selectedCategory}
          onChange={(e, newValue) => setSelectedCategory(newValue)}
          variant="scrollable"
          scrollButtons="auto"
          sx={{
            '& .MuiTab-root': {
              fontWeight: 600,
              fontSize: '1rem',
              minHeight: 64,
              position: 'relative',
              transition: 'all 0.3s ease',
              opacity: draggedCategory === uniqueCategories[selectedCategory] ? 0.5 : 1,
              transform: draggedCategory === uniqueCategories[selectedCategory] ? 'scale(0.95)' : 'scale(1)',
            }
          }}
        >
          {uniqueCategories.map((category, index) => (
            <Tab
              key={category}
              draggable
              onDragStart={(e) => handleCategoryDragStart(e, category)}
              onDragOver={(e) => handleCategoryDragOver(e, category)}
              onDragLeave={handleCategoryDragLeave}
              onDrop={(e) => handleCategoryDrop(e, category)}
              label={
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1,
                    cursor: 'grab',
                    '&:active': { cursor: 'grabbing' },
                    position: 'relative',
                    '&::before': dragOverCategory === category ? {
                      content: '""',
                      position: 'absolute',
                      top: -8,
                      left: -8,
                      right: -8,
                      bottom: -8,
                      bgcolor: 'primary.main',
                      opacity: 0.2,
                      borderRadius: 1,
                      zIndex: -1
                    } : {}
                  }}
                >
                  <DragIndicatorIcon sx={{ fontSize: 16, color: 'grey.600' }} />
                  <CategoryIcon />
                  <Typography variant="body1" sx={{ fontWeight: 600 }}>
                    {category}
                  </Typography>
                  <Box sx={{ display: 'flex', gap: 0.5 }}>
                    <Chip
                      label={dishesByCategory[category]?.length || 0}
                      size="small"
                      color="primary"
                      sx={{ minWidth: 20, height: 20, fontSize: '0.75rem' }}
                    />
                    {(() => {
                      const subcategories = new Set(dishesByCategory[category]?.filter(dish => dish.DishSubcategory).map(dish => dish.DishSubcategory) || []);
                      return subcategories.size > 0 && (
                        <Chip
                          label={subcategories.size}
                          size="small"
                          color="secondary"
                          sx={{ minWidth: 16, height: 16, fontSize: '0.65rem' }}
                        />
                      );
                    })()}
                  </Box>
                </Box>
              }
            />
          ))}
        </Tabs>
      </Paper>

      <Fade in timeout={300}>
        <Box>
          {uniqueCategories[selectedCategory] && (
            <Box>
              <Typography variant="h5" sx={{ mb: 3, fontWeight: 700, color: 'primary.main' }}>
                {uniqueCategories[selectedCategory]} ({dishesByCategory[uniqueCategories[selectedCategory]]?.length || 0} items)
              </Typography>
              <Grid container spacing={3}>
                {dishesByCategory[uniqueCategories[selectedCategory]]?.map((dish) => (
                  <Grid item xs={12} sm={6} md={4} lg={3} key={dish._id}>
                    {renderDishCard(dish)}
                  </Grid>
                ))}
              </Grid>
            </Box>
          )}
        </Box>
      </Fade>
    </Box>
  );

  const renderAccordionCategoryView = () => (
    <Box sx={{ mt: 3 }}>
      {Object.entries(dishesByCategory).map(([category, dishes], index) => (
        <Accordion
          key={category}
          draggable
          onDragStart={(e) => handleCategoryDragStart(e, category)}
          onDragOver={(e) => handleCategoryDragOver(e, category)}
          onDragLeave={handleCategoryDragLeave}
          onDrop={(e) => handleCategoryDrop(e, category)}
          sx={{
            mb: 2,
            cursor: 'grab',
            transition: 'all 0.3s ease',
            opacity: draggedCategory === category ? 0.5 : 1,
            transform: draggedCategory === category ? 'scale(0.98)' : 'scale(1)',
            '&:hover': {
              bgcolor: 'rgba(0,0,0,0.02)',
            },
            '&:active': {
              cursor: 'grabbing',
            },
            '&::before': dragOverCategory === category ? {
              content: '""',
              position: 'absolute',
              top: -4,
              left: -4,
              right: -4,
              bottom: -4,
              bgcolor: 'primary.main',
              opacity: 0.1,
              borderRadius: 1,
              zIndex: -1
            } : {}
          }}
        >
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, width: '100%' }}>
              <IconButton
                size="small"
                sx={{
                  cursor: 'grab',
                  '&:active': { cursor: 'grabbing' }
                }}
              >
                <DragIndicatorIcon />
              </IconButton>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                {category} ({dishes.length} items)
                {(() => {
                  const subcategories = new Set(dishes.filter(dish => dish.DishSubcategory).map(dish => dish.DishSubcategory));
                  return subcategories.size > 0 && (
                    <Chip
                      label={`${subcategories.size} subcat(s)`}
                      size="small"
                      color="secondary"
                      variant="outlined"
                      sx={{ ml: 1, fontSize: '0.75rem' }}
                    />
                  );
                })()}
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ ml: 'auto' }}>
                Position: {index + 1}
              </Typography>
            </Box>
          </AccordionSummary>
          <AccordionDetails>
            <Grid container spacing={2}>
              {dishes.map((dish) => (
                <Grid item xs={12} sm={6} md={4} lg={3} key={dish._id}>
                  {renderDishCard(dish)}
                </Grid>
              ))}
            </Grid>
          </AccordionDetails>
        </Accordion>
      ))}
    </Box>
  );

  return (
    <Box sx={{ p: 3, bgcolor: '#f7fafd', minHeight: '100vh', mt: 2 }}>
      {/* Header Controls */}
      <Paper sx={{ p: 3, mb: 3, borderRadius: 3 }}>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="h4" sx={{ fontWeight: 800, color: 'primary.main' }}>
            All Dishes
          </Typography>

          <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
            {/* Search Bar */}
            <TextField
              placeholder="Search dishes by name or description..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              size="small"
              sx={{
                minWidth: 300,
                '& .MuiOutlinedInput-root': {
                  borderRadius: 2,
                  bgcolor: 'background.paper',
                  '&:hover': {
                    bgcolor: 'grey.50'
                  },
                  '&.Mui-focused': {
                    bgcolor: 'background.paper'
                  }
                }
              }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon color="action" />
                  </InputAdornment>
                ),
                endAdornment: searchQuery && (
                  <InputAdornment position="end">
                    <IconButton
                      size="small"
                      onClick={() => setSearchQuery('')}
                      edge="end"
                    >
                      <ClearIcon />
                    </IconButton>
                  </InputAdornment>
                )
              }}
            />

            <Button
              variant="contained"
              startIcon={<CloudUploadIcon />}
              onClick={handleExcelImportOpen}
              sx={{
                bgcolor: 'success.main',
                '&:hover': { bgcolor: 'success.dark' },
                fontWeight: 600
              }}
            >
              Bulk Import
            </Button>

            {/* Image loading status */}
            {imageStats.total > 0 && (
              <Chip
                label={`Images: ${imageStats.loaded}/${imageStats.total} loaded${imageStats.failed > 0 ? `, ${imageStats.failed} failed` : ''}`}
                color={imageStats.failed > 0 ? 'error' : imageStats.loaded === imageStats.total ? 'success' : 'warning'}
                size="small"
                sx={{ fontWeight: 600 }}
              />
            )}

            {/* Debug button for image troubleshooting */}
            {process.env.NODE_ENV === 'development' && (
              <Button
                variant="outlined"
                onClick={() => {
                  testImageUrls();
                  testBackendConnectivity();
                }}
                sx={{ fontWeight: 600 }}
              >
                Debug Images
              </Button>
            )}

            {/* Debug button for API testing */}
            {process.env.NODE_ENV === 'development' && (
              <Button
                variant="outlined"
                color="secondary"
                onClick={async () => {
                  try {
                    console.log('Testing API connectivity...');
                    const response = await api.get('/dishes');
                    console.log('API Response:', response.data);
                    setSnackbar({
                      open: true,
                      message: `API connected successfully. Found ${response.data?.length || 0} dishes.`,
                      severity: 'success'
                    });
                  } catch (error) {
                    console.error('API Test Error:', error);
                    setSnackbar({
                      open: true,
                      message: `API Error: ${error.message}`,
                      severity: 'error'
                    });
                  }
                }}
                sx={{ fontWeight: 600 }}
              >
                Test API
              </Button>
            )}

            <FormControl size="small" sx={{ minWidth: 200 }}>
              <InputLabel>Filter by Category</InputLabel>
              <Select
                value={categoryFilter}
                label="Filter by Category"
                onChange={e => setCategoryFilter(e.target.value)}
                startAdornment={<FilterListIcon sx={{ mr: 1 }} />}
              >
                {categories.map((cat, idx) => (
                  <MenuItem value={cat} key={idx}>{cat}</MenuItem>
                ))}
              </Select>
            </FormControl>

            {/* Search Results Counter */}
            {searchQuery && (
              <Chip
                label={`${filteredDishes.length} result${filteredDishes.length !== 1 ? 's' : ''} found`}
                color="primary"
                variant="outlined"
                size="small"
                sx={{ fontWeight: 600 }}
              />
            )}

            <Box sx={{ display: 'flex', bgcolor: 'grey.100', borderRadius: 1 }}>
              <Tooltip title="Card View">
                <IconButton
                  onClick={() => setViewMode('cards')}
                  sx={{
                    bgcolor: viewMode === 'cards' ? 'primary.main' : 'transparent',
                    color: viewMode === 'cards' ? 'white' : 'grey.600',
                    '&:hover': { bgcolor: viewMode === 'cards' ? 'primary.dark' : 'grey.200' }
                  }}
                >
                  <ViewModuleIcon />
                </IconButton>
              </Tooltip>
              <Tooltip title="List View">
                <IconButton
                  onClick={() => setViewMode('list')}
                  sx={{
                    bgcolor: viewMode === 'list' ? 'primary.main' : 'transparent',
                    color: viewMode === 'list' ? 'white' : 'grey.600',
                    '&:hover': { bgcolor: viewMode === 'list' ? 'primary.dark' : 'grey.200' }
                  }}
                >
                  <ViewListIcon />
                </IconButton>
              </Tooltip>
              <Tooltip title="Category List View">
                <IconButton
                  onClick={() => setViewMode('category')}
                  sx={{
                    bgcolor: viewMode === 'category' ? 'primary.main' : 'transparent',
                    color: viewMode === 'category' ? 'white' : 'grey.600',
                    '&:hover': { bgcolor: viewMode === 'category' ? 'primary.dark' : 'grey.200' }
                  }}
                >
                  <CategoryIcon />
                </IconButton>
              </Tooltip>
            </Box>
          </Box>
        </Box>
      </Paper>

      {/* Content */}
      <Fade in timeout={500}>
        <Box>
          {/* No Results Message */}
          {searchQuery && filteredDishes.length === 0 && (
            <Box sx={{
              textAlign: 'center',
              py: 8,
              bgcolor: 'background.paper',
              borderRadius: 2,
              border: '1px dashed',
              borderColor: 'grey.300'
            }}>
              <SearchIcon sx={{ fontSize: 64, color: 'grey.400', mb: 2 }} />
              <Typography variant="h6" color="text.secondary" sx={{ mb: 1 }}>
                No dishes found
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                No dishes match your search for "{searchQuery}"
              </Typography>
              <Button
                variant="outlined"
                onClick={() => setSearchQuery('')}
                startIcon={<ClearIcon />}
              >
                Clear Search
              </Button>
            </Box>
          )}

          {/* Results */}
          {(!searchQuery || filteredDishes.length > 0) && (
            <>
              {viewMode === 'cards' && (
                <Grid container spacing={3}>
                  {filteredDishes.map((dish) => (
                    <Grid item xs={12} sm={6} md={4} lg={3} key={dish._id}>
                      {renderDishCard(dish)}
                    </Grid>
                  ))}
                </Grid>
              )}

              {viewMode === 'list' && renderListView()}

              {viewMode === 'category' && renderCategoryListView()}
            </>
          )}
        </Box>
      </Fade>

      {/* Dialogs */}
      <Dialog open={openDeleteDialog} onClose={handleDeleteClose}>
        <DialogTitle>Delete Dish</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete "{selectedDish?.DishName}"?
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleDeleteClose}>Cancel</Button>
          <Button onClick={deleteDishRequest} variant="contained" color="error">
            Delete
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={isEditOpen} onClose={handleUpdateClose} maxWidth="md" fullWidth>
        <DialogTitle sx={{
          fontWeight: 700,
          color: 'primary.main',
          borderBottom: '1px solid #eee',
          pb: 2
        }}>
          Edit Dish: {selectedDish?.DishName}
        </DialogTitle>
        <DialogContent sx={{ pt: 3 }}>
          <Grid container spacing={3}>
            <Grid item xs={12} md={6}>
              <TextField
                autoFocus
                margin="dense"
                label="Dish Name"
                type="text"
                fullWidth
                value={editFormData.DishName}
                onChange={(e) => setEditFormData({ ...editFormData, DishName: e.target.value })}
                sx={{ mb: 2 }}
              />
              <TextField
                margin="dense"
                label="Dish Description"
                type="text"
                fullWidth
                multiline
                rows={3}
                value={editFormData.DishDescription}
                onChange={(e) => setEditFormData({ ...editFormData, DishDescription: e.target.value })}
                sx={{ mb: 2 }}
              />
              <TextField
                margin="dense"
                label="Online Price"
                type="number"
                fullWidth
                value={editFormData.DishPrice}
                onChange={(e) => setEditFormData({ ...editFormData, DishPrice: Number(e.target.value) })}
                InputProps={{
                  startAdornment: <Typography sx={{ mr: 1 }}>₹</Typography>
                }}
                sx={{ mb: 2 }}
              />
              <TextField
                margin="dense"
                label="Dining Price"
                type="number"
                fullWidth
                value={editFormData.DiningPrice}
                onChange={(e) => setEditFormData({ ...editFormData, DiningPrice: Number(e.target.value) })}
                InputProps={{
                  startAdornment: <Typography sx={{ mr: 1 }}>₹</Typography>
                }}
                sx={{ mb: 2 }}
              />
              <FormControl fullWidth sx={{ mb: 2 }}>
                <InputLabel>Dish Category</InputLabel>
                <Select
                  value={editFormData.DishCategory}
                  label="Dish Category"
                  onChange={(e) => {
                    if (e.target.value === 'new') {
                      setShowNewCategoryInput(true);
                      setEditFormData({ ...editFormData, DishCategory: '' });
                    } else {
                      setShowNewCategoryInput(false);
                      setEditFormData({ ...editFormData, DishCategory: e.target.value });
                    }
                  }}
                >
                  {uniqueCategories.map((category) => (
                    <MenuItem key={category} value={category}>
                      {category}
                    </MenuItem>
                  ))}
                  <MenuItem value="new" sx={{ color: 'primary.main', fontWeight: 600 }}>
                    + Create New Category
                  </MenuItem>
                  <MenuItem value="">
                    <em>No Category</em>
                  </MenuItem>
                </Select>
              </FormControl>

              <Box sx={{ display: 'flex', gap: 1, mb: 2, flexWrap: 'wrap' }}>
                <Button
                  variant="outlined"
                  size="small"
                  onClick={() => setOpenCategoryManager(true)}
                  sx={{ fontSize: '0.75rem' }}
                >
                  Manage Categories
                </Button>
                <Button
                  variant="outlined"
                  size="small"
                  onClick={handleCategoryRenameOpen}
                  sx={{ fontSize: '0.75rem', borderColor: 'info.main', color: 'info.main' }}
                >
                  Rename Category
                </Button>
                <Button
                  variant="outlined"
                  size="small"
                  onClick={handleSubcategoryOpen}
                  sx={{ fontSize: '0.75rem', borderColor: 'secondary.main', color: 'secondary.main' }}
                >
                  Manage Subcategories
                </Button>
                <Typography variant="caption" color="text.secondary" sx={{ alignSelf: 'center' }}>
                  {uniqueCategories.length} categories available
                </Typography>
              </Box>

              {editFormData.DishCategory && (
                <Box sx={{
                  p: 1.5,
                  bgcolor: 'primary.light',
                  borderRadius: 1,
                  mb: 2,
                  border: '1px solid',
                  borderColor: 'primary.main',
                  opacity: 0.8
                }}>
                  <Typography variant="caption" color="primary.main" sx={{ fontWeight: 600, display: 'block', mb: 0.5 }}>
                    Selected Category: {editFormData.DishCategory}
                  </Typography>
                  <Typography variant="caption" color="primary.main">
                    {allDishes.filter(dish => dish.DishCategory === editFormData.DishCategory).length} dish{allDishes.filter(dish => dish.DishCategory === editFormData.DishCategory).length !== 1 ? 'es' : ''} in this category
                  </Typography>
                </Box>
              )}

              {showNewCategoryInput && (
                <TextField
                  margin="dense"
                  label="New Category Name"
                  type="text"
                  fullWidth
                  value={newCategory}
                  onChange={(e) => {
                    setNewCategory(e.target.value);
                    setEditFormData({ ...editFormData, DishCategory: e.target.value });
                  }}
                  sx={{ mb: 2 }}
                  placeholder="Enter new category name"
                />
              )}
              <FormControl fullWidth sx={{ mb: 2 }}>
                <InputLabel>Dish Type</InputLabel>
                <Select
                  value={editFormData.DishType}
                  label="Dish Type"
                  onChange={(e) => setEditFormData({ ...editFormData, DishType: e.target.value })}
                >
                  <MenuItem value="veg">Vegetarian</MenuItem>
                  <MenuItem value="nonveg">Non-Vegetarian</MenuItem>
                  <MenuItem value="egg">Egg</MenuItem>
                </Select>
              </FormControl>
              <FormControlLabel
                control={
                  <Switch
                    checked={editFormData.available}
                    onChange={(e) => setEditFormData({ ...editFormData, available: e.target.checked })}
                    color="success"
                  />
                }
                label="Available"
              />

              {/* Variants Section */}
              <Box sx={{ mt: 3 }}>
                <Divider sx={{ my: 2 }}>
                  <Chip label="Variants (Sizes/Portions)" color="primary" />
                </Divider>
                <FormControlLabel
                  control={
                    <Switch
                      checked={editFormData.hasVariants}
                      onChange={(e) => setEditFormData({ ...editFormData, hasVariants: e.target.checked })}
                      color="primary"
                    />
                  }
                  label="Enable Variants"
                />
                {editFormData.hasVariants && (
                  <Box sx={{ mt: 2 }}>
                    <Button
                      variant="outlined"
                      startIcon={<AddCircleOutlineIcon />}
                      onClick={() => setOpenVariantDialog(true)}
                      sx={{ mb: 2 }}
                    >
                      Add Variant
                    </Button>
                    <List dense>
                      {editFormData.variants.map((variant, index) => (
                        <ListItem key={index} sx={{ border: 1, borderColor: 'divider', borderRadius: 1, mb: 1 }}>
                          <ListItemText
                            primary={variant.name}
                            secondary={`Online: ₹${variant.price} ${variant.diningPrice ? `| Dining: ₹${variant.diningPrice}` : ''}`}
                          />
                          <ListItemSecondaryAction>
                            <Stack direction="row" spacing={1}>
                              <IconButton
                                onClick={() => handleEditVariant(variant, index)}
                                color="primary"
                                size="small"
                              >
                                <EditIcon />
                              </IconButton>
                              <Switch
                                checked={variant.available}
                                onChange={() => toggleVariantAvailability(index)}
                                size="small"
                              />
                              <IconButton
                                edge="end"
                                onClick={() => handleRemoveVariant(index)}
                                color="error"
                                size="small"
                              >
                                <DeleteIcon />
                              </IconButton>
                            </Stack>
                          </ListItemSecondaryAction>
                        </ListItem>
                      ))}
                    </List>
                  </Box>
                )}
              </Box>

              {/* Addons Section */}
              <Box sx={{ mt: 3 }}>
                <Divider sx={{ my: 2 }}>
                  <Chip label="Addons (Extra Toppings/Ingredients)" color="secondary" />
                </Divider>
                <FormControlLabel
                  control={
                    <Switch
                      checked={editFormData.hasAddons}
                      onChange={(e) => setEditFormData({ ...editFormData, hasAddons: e.target.checked })}
                      color="secondary"
                    />
                  }
                  label="Enable Addons"
                />
                {editFormData.hasAddons && (
                  <Box sx={{ mt: 2 }}>
                    <Box sx={{ display: 'flex', gap: 1, mb: 2, flexWrap: 'wrap' }}>
                      <Button
                        variant="outlined"
                        startIcon={<AddCircleOutlineIcon />}
                        onClick={() => {
                          setEditingAddonIndex(null);
                          setNewAddon({ name: '', price: '' });
                          setOpenAddonDialog(true);
                        }}
                      >
                        Add Addon
                      </Button>
                      <Button
                        variant="outlined"
                        color="secondary"
                        startIcon={<EditIcon />}
                        onClick={handleBulkAddonOpen}
                        sx={{
                          borderColor: 'warning.main',
                          color: 'warning.main',
                          '&:hover': {
                            borderColor: 'warning.dark',
                            bgcolor: 'warning.light',
                            color: 'warning.dark'
                          }
                        }}
                      >
                        Bulk Rename Addons
                      </Button>
                    </Box>
                    <List dense>
                      {editFormData.addons.map((addon, index) => (
                        <ListItem key={index} sx={{
                          border: 1,
                          borderColor: 'divider',
                          borderRadius: 1,
                          mb: 1,
                          bgcolor: 'background.paper',
                          '&:hover': {
                            bgcolor: 'grey.50',
                            borderColor: 'primary.main'
                          }
                        }}>
                          <ListItemText
                            primary={
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <Typography variant="body1" sx={{ fontWeight: 600 }}>
                                  {addon.name}
                                </Typography>
                                <Chip
                                  label={addon.available ? 'Available' : 'Unavailable'}
                                  size="small"
                                  color={addon.available ? 'success' : 'default'}
                                  variant="outlined"
                                />
                              </Box>
                            }
                            secondary={
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mt: 0.5 }}>
                                <Typography variant="body2" color="primary" sx={{ fontWeight: 700 }}>
                                  ₹{addon.price}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                  Addon #{index + 1}
                                </Typography>
                              </Box>
                            }
                          />
                          <ListItemSecondaryAction>
                            <Stack direction="row" spacing={1}>
                              <Tooltip title="Edit Addon">
                                <IconButton
                                  edge="end"
                                  onClick={() => handleEditAddon(index)}
                                  color="primary"
                                  size="small"
                                >
                                  <EditIcon />
                                </IconButton>
                              </Tooltip>
                              <Tooltip title="Toggle Availability">
                                <Switch
                                  checked={addon.available}
                                  onChange={() => toggleAddonAvailability(index)}
                                  size="small"
                                  color="success"
                                />
                              </Tooltip>
                              <Tooltip title="Delete Addon">
                                <IconButton
                                  edge="end"
                                  onClick={() => handleRemoveAddon(index)}
                                  color="error"
                                  size="small"
                                >
                                  <DeleteIcon />
                                </IconButton>
                              </Tooltip>
                            </Stack>
                          </ListItemSecondaryAction>
                        </ListItem>
                      ))}
                    </List>
                    {editFormData.addons.length === 0 && (
                      <Box sx={{
                        textAlign: 'center',
                        py: 3,
                        bgcolor: 'grey.50',
                        borderRadius: 1,
                        border: '1px dashed',
                        borderColor: 'grey.300'
                      }}>
                        <Typography variant="body2" color="text.secondary">
                          No addons added yet. Click "Add Addon" to create your first addon.
                        </Typography>
                      </Box>
                    )}
                  </Box>
                )}
              </Box>
            </Grid>
            <Grid item xs={12} md={6}>
              <Box sx={{
                border: '2px dashed #ddd',
                borderRadius: 2,
                p: 3,
                textAlign: 'center',
                bgcolor: '#fafafa',
                mb: 2
              }}>
                <input
                  id="image-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  style={{ display: 'none' }}
                />
                <label htmlFor="image-upload">
                  <Button
                    variant="outlined"
                    component="span"
                    fullWidth
                    startIcon={<AddPhotoAlternateIcon />}
                    sx={{ mb: 2 }}
                  >
                    {selectedImage ? selectedImage.name : 'Upload New Image'}
                  </Button>
                </label>
                {(imagePreview || selectedDish?.DishImage) && (
                  <Box sx={{ mt: 2 }}>
                    <Typography variant="caption" color="success.main" sx={{ fontWeight: 600, mb: 1, display: 'block' }}>
                      {selectedImage ? 'New Image Preview:' : 'Current Image:'}
                    </Typography>
                    {imagePreview ? (
                      <img
                        src={imagePreview}
                        alt="Preview"
                        style={{
                          maxWidth: '100%',
                          maxHeight: 200,
                          borderRadius: 8,
                          objectFit: 'cover'
                        }}
                      />
                    ) : selectedDish?.DishImage ? (
                      <img
                        src={getImageUrl(selectedDish?.DishImage)}
                        alt="Current"
                        style={{
                          maxWidth: '100%',
                          maxHeight: 200,
                          borderRadius: 8,
                          objectFit: 'cover'
                        }}
                        onError={(e) => {
                          console.log('Edit dialog image failed to load:', selectedDish?.DishImage);
                          console.log('Attempted URL:', getImageUrl(selectedDish?.DishImage));
                          e.target.style.display = 'none';
                          e.target.nextSibling.style.display = 'flex';
                        }}
                        onLoad={handleImageLoad}
                      />
                    ) : null}
                    {selectedDish?.DishImage && (
                      <Box
                        sx={{
                          display: 'none',
                          maxWidth: '100%',
                          height: 200,
                          borderRadius: 8,
                          bgcolor: 'grey.100',
                          border: '2px dashed',
                          borderColor: 'grey.300',
                          color: 'grey.500',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                      >
                        <ImageIcon sx={{ fontSize: 32, mb: 1, opacity: 0.6 }} />
                        <Typography variant="caption" sx={{ opacity: 0.6 }}>
                          Image not found
                        </Typography>
                      </Box>
                    )}
                  </Box>
                )}
              </Box>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ p: 3, pt: 0 }}>
          <Button onClick={handleUpdateClose} sx={{ borderRadius: 2, px: 3 }}>
            Cancel
          </Button>
          <Button
            onClick={handleEditSubmit}
            variant="contained"
            color="primary"
            sx={{ borderRadius: 2, px: 3, fontWeight: 600 }}
          >
            Update Dish
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
      >
        <Alert
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          severity={snackbar.severity}
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>

      {/* Excel Import Dialog */}
      <ExcelImport
        open={openExcelImport}
        onClose={handleExcelImportClose}
        onImportSuccess={handleImportSuccess}
      />

      {/* Category Management Dialog */}
      <Dialog
        open={openCategoryManager}
        onClose={() => setOpenCategoryManager(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle sx={{
          fontWeight: 700,
          color: 'primary.main',
          borderBottom: '1px solid #eee',
          pb: 2
        }}>
          Manage Categories
        </DialogTitle>
        <DialogContent sx={{ pt: 3 }}>
          <Box sx={{ mb: 3 }}>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              View and manage dish categories. Categories are automatically created when dishes are added.
            </Typography>
          </Box>

          <Grid container spacing={2}>
            {uniqueCategories.map((category) => {
              const dishCount = allDishes.filter(dish => dish.DishCategory === category).length;
              return (
                <Grid item xs={12} sm={6} md={4} key={category}>
                  <Paper sx={{
                    p: 2,
                    border: '1px solid',
                    borderColor: 'grey.200',
                    borderRadius: 2,
                    '&:hover': {
                      borderColor: 'primary.main',
                      bgcolor: 'primary.light',
                      opacity: 0.1
                    }
                  }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Typography variant="h6" sx={{ fontWeight: 600 }}>
                        {category}
                      </Typography>
                      <Chip
                        label={`${dishCount} dish${dishCount !== 1 ? 'es' : ''}`}
                        size="small"
                        color="primary"
                        variant="outlined"
                      />
                    </Box>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                      {dishCount === 0 ? 'No dishes in this category' :
                        `${dishCount} dish${dishCount !== 1 ? 'es' : ''} currently available`}
                    </Typography>
                  </Paper>
                </Grid>
              );
            })}
          </Grid>

          {uniqueCategories.length === 0 && (
            <Box sx={{
              textAlign: 'center',
              py: 4,
              bgcolor: 'grey.50',
              borderRadius: 2
            }}>
              <Typography variant="h6" color="text.secondary" sx={{ mb: 1 }}>
                No Categories Found
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Categories will appear here when dishes are added with categories.
              </Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 3, pt: 0 }}>
          <Button
            onClick={() => setOpenCategoryManager(false)}
            sx={{ borderRadius: 2, px: 3 }}
          >
            Close
          </Button>
        </DialogActions>
      </Dialog>

      {/* Category Rename Dialog */}
      <Dialog open={openCategoryRenameDialog} onClose={handleCategoryRenameClose} maxWidth="md" fullWidth>
        <DialogTitle sx={{
          fontWeight: 700,
          color: 'info.main',
          borderBottom: '1px solid #eee',
          pb: 2
        }}>
          Rename Category
        </DialogTitle>
        <DialogContent sx={{ pt: 3 }}>
          <Box sx={{ mb: 3 }}>
            <Typography variant="body2" color="text.secondary">
              Rename a category across all dishes. This will update the category name in every dish that currently has this category.
            </Typography>
          </Box>

          <Grid container spacing={3}>
            <Grid item xs={12} md={6}>
              <FormControl fullWidth sx={{ mb: 3 }}>
                <InputLabel>Select Category to Rename</InputLabel>
                <Select
                  value={categoryRenameData.oldName}
                  label="Select Category to Rename"
                  onChange={(e) => setCategoryRenameData({ ...categoryRenameData, oldName: e.target.value })}
                >
                  {uniqueCategories.map(category => {
                    const dishCount = allDishes.filter(dish => dish.DishCategory === category).length;
                    return (
                      <MenuItem key={category} value={category}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                          <Typography>{category}</Typography>
                          <Chip
                            label={`${dishCount} dish(es)`}
                            size="small"
                            color="primary"
                            variant="outlined"
                          />
                        </Box>
                      </MenuItem>
                    );
                  })}
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="New Category Name"
                placeholder="Enter new name for the category"
                value={categoryRenameData.newName}
                onChange={(e) => setCategoryRenameData({ ...categoryRenameData, newName: e.target.value })}
                sx={{ mb: 3 }}
                InputProps={{
                  startAdornment: <Typography sx={{ mr: 1, color: 'text.secondary' }}>🔄</Typography>
                }}
              />
            </Grid>
          </Grid>

          {categoryRenameData.oldName && (
            <Box sx={{
              p: 3,
              bgcolor: 'info.light',
              borderRadius: 2,
              border: '1px solid',
              borderColor: 'info.main',
              opacity: 0.9
            }}>
              <Typography variant="h6" color="info.dark" sx={{ fontWeight: 700, mb: 2 }}>
                Preview: Rename "{categoryRenameData.oldName}"
              </Typography>

              <Typography variant="body2" color="info.dark" sx={{ mb: 2 }}>
                This will rename the category "{categoryRenameData.oldName}" to "{categoryRenameData.newName || '[New Name]'}" in the following dishes:
              </Typography>

              <Box sx={{ maxHeight: 200, overflowY: 'auto' }}>
                {allDishes.filter(dish => dish.DishCategory === categoryRenameData.oldName).map((dish, index) => (
                  <Box key={dish._id} sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    p: 1,
                    mb: 1,
                    bgcolor: 'background.paper',
                    borderRadius: 1,
                    border: '1px solid',
                    borderColor: 'info.main',
                    opacity: 0.8
                  }}>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {index + 1}. {dish.DishName}
                    </Typography>
                    <Chip
                      label={dish.DishSubcategory || 'No Subcategory'}
                      size="small"
                      color="secondary"
                      variant="outlined"
                    />
                  </Box>
                ))}
              </Box>

              <Typography variant="caption" color="info.dark" sx={{ display: 'block', mt: 2, fontWeight: 600 }}>
                Total: {allDishes.filter(dish => dish.DishCategory === categoryRenameData.oldName).length} dish(es) will be updated
              </Typography>
            </Box>
          )}

          {categoryRenameData.oldName && categoryRenameData.newName && (
            <Box sx={{
              p: 2,
              bgcolor: 'success.light',
              borderRadius: 1,
              border: '1px solid',
              borderColor: 'success.main',
              mt: 2
            }}>
              <Typography variant="body2" color="success.dark" sx={{ fontWeight: 600 }}>
                ✅ Ready to rename "{categoryRenameData.oldName}" to "{categoryRenameData.newName}" across {allDishes.filter(dish => dish.DishCategory === categoryRenameData.oldName).length} dish(es)
              </Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 3, pt: 0 }}>
          <Button onClick={handleCategoryRenameClose} sx={{ borderRadius: 2, px: 3 }}>
            Cancel
          </Button>
          <Button
            onClick={handleCategoryRenameSubmit}
            color="info"
            variant="contained"
            disabled={!categoryRenameData.oldName || !categoryRenameData.newName}
            sx={{ borderRadius: 2, px: 3, fontWeight: 600 }}
          >
            Rename Category
          </Button>
        </DialogActions>
      </Dialog>

      {/* Subcategory Management Dialog */}
      <Dialog open={openSubcategoryDialog} onClose={handleSubcategoryClose} maxWidth="md" fullWidth>
        <DialogTitle sx={{
          fontWeight: 700,
          color: 'secondary.main',
          borderBottom: '1px solid #eee',
          pb: 2
        }}>
          Manage Subcategories
        </DialogTitle>
        <DialogContent sx={{ pt: 3 }}>
          <Box sx={{ mb: 3 }}>
            <Typography variant="body2" color="text.secondary">
              Add or remove subcategories for dishes within a specific category. Subcategories help organize dishes further within categories.
            </Typography>
          </Box>

          <Grid container spacing={3}>
            <Grid item xs={12} md={6}>
              <FormControl fullWidth sx={{ mb: 3 }}>
                <InputLabel>Select Category</InputLabel>
                <Select
                  value={subcategoryData.category}
                  label="Select Category"
                  onChange={(e) => setSubcategoryData({ ...subcategoryData, category: e.target.value })}
                >
                  {uniqueCategories.map(category => {
                    const dishCount = allDishes.filter(dish => dish.DishCategory === category).length;
                    const subcategoryCount = new Set(allDishes.filter(dish => dish.DishCategory === category && dish.DishSubcategory).map(dish => dish.DishSubcategory)).size;
                    return (
                      <MenuItem key={category} value={category}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                          <Typography>{category}</Typography>
                          <Box sx={{ display: 'flex', gap: 1 }}>
                            <Chip
                              label={`${dishCount} dish(es)`}
                              size="small"
                              color="primary"
                              variant="outlined"
                            />
                            <Chip
                              label={`${subcategoryCount} subcat(s)`}
                              size="small"
                              color="secondary"
                              variant="outlined"
                            />
                          </Box>
                        </Box>
                      </MenuItem>
                    );
                  })}
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12} md={6}>
              <FormControl fullWidth sx={{ mb: 3 }}>
                <InputLabel>Action</InputLabel>
                <Select
                  value={subcategoryData.action}
                  label="Action"
                  onChange={(e) => setSubcategoryData({ ...subcategoryData, action: e.target.value })}
                >
                  <MenuItem value="add">Add Subcategory</MenuItem>
                  <MenuItem value="remove">Remove Subcategory</MenuItem>
                </Select>
              </FormControl>
            </Grid>
          </Grid>

          {subcategoryData.action === 'add' && (
            <TextField
              fullWidth
              label="Subcategory Name"
              placeholder="e.g., Spicy, Mild, Vegetarian, Non-Vegetarian"
              value={subcategoryData.subcategory}
              onChange={(e) => setSubcategoryData({ ...subcategoryData, subcategory: e.target.value })}
              sx={{ mb: 3 }}
              InputProps={{
                startAdornment: <Typography sx={{ mr: 1, color: 'text.secondary' }}>📂</Typography>
              }}
            />
          )}

          {subcategoryData.action === 'remove' && subcategoryData.category && (
            <FormControl fullWidth sx={{ mb: 3 }}>
              <InputLabel>Select Subcategory to Remove</InputLabel>
              <Select
                value={subcategoryData.subcategory}
                label="Select Subcategory to Remove"
                onChange={(e) => setSubcategoryData({ ...subcategoryData, subcategory: e.target.value })}
              >
                {(() => {
                  const subcategories = new Set();
                  allDishes.forEach(dish => {
                    if (dish.DishCategory === subcategoryData.category && dish.DishSubcategory) {
                      subcategories.add(dish.DishSubcategory);
                    }
                  });
                  return Array.from(subcategories).sort().map(subcategory => {
                    const dishCount = allDishes.filter(dish =>
                      dish.DishCategory === subcategoryData.category &&
                      dish.DishSubcategory === subcategory
                    ).length;
                    return (
                      <MenuItem key={subcategory} value={subcategory}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                          <Typography>{subcategory}</Typography>
                          <Chip
                            label={`${dishCount} dish(es)`}
                            size="small"
                            color="secondary"
                            variant="outlined"
                          />
                        </Box>
                      </MenuItem>
                    );
                  });
                })()}
              </Select>
            </FormControl>
          )}

          {subcategoryData.category && subcategoryData.subcategory && (
            <Box sx={{
              p: 3,
              bgcolor: 'secondary.light',
              borderRadius: 2,
              border: '1px solid',
              borderColor: 'secondary.main',
              opacity: 0.9
            }}>
              <Typography variant="h6" color="secondary.dark" sx={{ fontWeight: 700, mb: 2 }}>
                Preview: {subcategoryData.action === 'add' ? 'Add' : 'Remove'} Subcategory
              </Typography>

              <Typography variant="body2" color="secondary.dark" sx={{ mb: 2 }}>
                {subcategoryData.action === 'add'
                  ? `This will add subcategory "${subcategoryData.subcategory}" to all dishes in "${subcategoryData.category}"`
                  : `This will remove subcategory "${subcategoryData.subcategory}" from dishes in "${subcategoryData.category}"`
                }
              </Typography>

              <Box sx={{ maxHeight: 200, overflowY: 'auto' }}>
                {(() => {
                  const dishesToShow = subcategoryData.action === 'add'
                    ? allDishes.filter(dish => dish.DishCategory === subcategoryData.category)
                    : allDishes.filter(dish => dish.DishCategory === subcategoryData.category && dish.DishSubcategory === subcategoryData.subcategory);

                  return dishesToShow.map((dish, index) => (
                    <Box key={dish._id} sx={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      p: 1,
                      mb: 1,
                      bgcolor: 'background.paper',
                      borderRadius: 1,
                      border: '1px solid',
                      borderColor: 'secondary.main',
                      opacity: 0.8
                    }}>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {index + 1}. {dish.DishName}
                      </Typography>
                      <Chip
                        label={dish.DishSubcategory || 'No Subcategory'}
                        size="small"
                        color="secondary"
                        variant="outlined"
                      />
                    </Box>
                  ));
                })()}
              </Box>

              <Typography variant="caption" color="secondary.dark" sx={{ display: 'block', mt: 2, fontWeight: 600 }}>
                Total: {(() => {
                  const count = subcategoryData.action === 'add'
                    ? allDishes.filter(dish => dish.DishCategory === subcategoryData.category).length
                    : allDishes.filter(dish => dish.DishCategory === subcategoryData.category && dish.DishSubcategory === subcategoryData.subcategory).length;
                  return `${count} dish(es) will be ${subcategoryData.action === 'add' ? 'updated' : 'affected'}`;
                })()}
              </Typography>
            </Box>
          )}

          {subcategoryData.category && subcategoryData.subcategory && (
            <Box sx={{
              p: 2,
              bgcolor: 'success.light',
              borderRadius: 1,
              border: '1px solid',
              borderColor: 'success.main',
              mt: 2
            }}>
              <Typography variant="body2" color="success.dark" sx={{ fontWeight: 600 }}>
                ✅ Ready to {subcategoryData.action} subcategory "{subcategoryData.subcategory}" {subcategoryData.action === 'add' ? 'to' : 'from'} dishes in "{subcategoryData.category}"
              </Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 3, pt: 0 }}>
          <Button onClick={handleSubcategoryClose} sx={{ borderRadius: 2, px: 3 }}>
            Cancel
          </Button>
          <Button
            onClick={handleSubcategorySubmit}
            color="secondary"
            variant="contained"
            disabled={!subcategoryData.category || !subcategoryData.subcategory}
            sx={{ borderRadius: 2, px: 3, fontWeight: 600 }}
          >
            {subcategoryData.action === 'add' ? 'Add Subcategory' : 'Remove Subcategory'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Variant Dialog */}
      <Dialog open={openVariantDialog} onClose={() => {
        setOpenVariantDialog(false);
        setEditingVariantIndex(null);
        setNewVariant({ name: '', price: '', diningPrice: '' });
      }}>
        <DialogTitle>{editingVariantIndex !== null ? 'Edit Variant' : 'Add New Variant'}</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Variant Name (e.g., Small, Medium, Large)"
            type="text"
            fullWidth
            value={newVariant.name}
            onChange={e => setNewVariant({ ...newVariant, name: e.target.value })}
            sx={{ mb: 2 }}
          />
          <TextField
            margin="dense"
            label="Online Price"
            type="number"
            fullWidth
            value={newVariant.price}
            onChange={e => setNewVariant({ ...newVariant, price: e.target.value })}
            inputProps={{ min: 0, step: 0.01 }}
            sx={{ mb: 2 }}
          />
          <TextField
            margin="dense"
            label="Dining Price (Optional)"
            type="number"
            fullWidth
            value={newVariant.diningPrice}
            onChange={e => setNewVariant({ ...newVariant, diningPrice: e.target.value })}
            inputProps={{ min: 0, step: 0.01 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => {
            setOpenVariantDialog(false);
            setEditingVariantIndex(null);
            setNewVariant({ name: '', price: '', diningPrice: '' });
          }} color="secondary">Cancel</Button>
          <Button onClick={handleAddVariant} color="primary" variant="contained" disabled={!newVariant.name || !newVariant.price}>
            {editingVariantIndex !== null ? 'Update' : 'Add'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Addon Dialog */}
      <Dialog open={openAddonDialog} onClose={handleCancelAddonEdit}>
        <DialogTitle sx={{
          fontWeight: 700,
          color: 'secondary.main',
          borderBottom: '1px solid #eee',
          pb: 2
        }}>
          {editingAddonIndex !== null ? 'Edit Addon' : 'Add New Addon'}
        </DialogTitle>
        <DialogContent sx={{ pt: 3 }}>
          <Box sx={{ mb: 3 }}>
            <Typography variant="body2" color="text.secondary">
              {editingAddonIndex !== null
                ? 'Update the addon name and price below.'
                : 'Add extra toppings, ingredients, or customizations that customers can choose from.'}
            </Typography>
          </Box>

          <TextField
            autoFocus
            margin="dense"
            label="Addon Name"
            placeholder="e.g., Extra Cheese, Extra Spice, Double Portion"
            type="text"
            fullWidth
            value={newAddon.name}
            onChange={e => setNewAddon({ ...newAddon, name: e.target.value })}
            sx={{ mb: 3 }}
            InputProps={{
              startAdornment: <Typography sx={{ mr: 1, color: 'text.secondary' }}>🍽️</Typography>
            }}
          />

          <TextField
            margin="dense"
            label="Online Price"
            type="number"
            fullWidth
            value={newAddon.price}
            onChange={e => setNewAddon({ ...newAddon, price: e.target.value })}
            inputProps={{ min: 0, step: 0.01 }}
            sx={{ mb: 2 }}
            InputProps={{
              startAdornment: <Typography sx={{ mr: 1 }}>₹</Typography>
            }}
          />

          {editingAddonIndex !== null && (
            <Box sx={{
              p: 2,
              bgcolor: 'info.light',
              borderRadius: 1,
              border: '1px solid',
              borderColor: 'info.main',
              opacity: 0.8
            }}>
              <Typography variant="caption" color="info.main" sx={{ fontWeight: 600, display: 'block', mb: 0.5 }}>
                Editing Addon #{editingAddonIndex + 1}
              </Typography>
              <Typography variant="caption" color="info.main">
                Current: {editFormData.addons[editingAddonIndex]?.name} - ₹{editFormData.addons[editingAddonIndex]?.price}
              </Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 3, pt: 0 }}>
          <Button onClick={handleCancelAddonEdit} sx={{ borderRadius: 2, px: 3 }}>
            Cancel
          </Button>
          <Button
            onClick={editingAddonIndex !== null ? handleUpdateAddon : handleAddAddon}
            color="secondary"
            variant="contained"
            disabled={!newAddon.name || !newAddon.price}
            sx={{ borderRadius: 2, px: 3, fontWeight: 600 }}
          >
            {editingAddonIndex !== null ? 'Update Addon' : 'Add Addon'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Bulk Addon Rename Dialog */}
      <Dialog open={openBulkAddonDialog} onClose={handleBulkAddonClose} maxWidth="md" fullWidth>
        <DialogTitle sx={{
          fontWeight: 700,
          color: 'warning.main',
          borderBottom: '1px solid #eee',
          pb: 2
        }}>
          Bulk Rename Addons
        </DialogTitle>
        <DialogContent sx={{ pt: 3 }}>
          <Box sx={{ mb: 3 }}>
            <Typography variant="body2" color="text.secondary">
              Rename all instances of a specific addon name across all dishes. This will update the addon name in every dish that contains it.
            </Typography>
          </Box>

          <Grid container spacing={3}>
            <Grid item xs={12} md={6}>
              <FormControl fullWidth sx={{ mb: 3 }}>
                <InputLabel>Select Addon to Rename</InputLabel>
                <Select
                  value={bulkAddonData.oldName}
                  label="Select Addon to Rename"
                  onChange={(e) => setBulkAddonData({ ...bulkAddonData, oldName: e.target.value })}
                >
                  {(() => {
                    const allAddonNames = new Set();
                    allDishes.forEach(dish => {
                      if (dish.addons && Array.isArray(dish.addons)) {
                        dish.addons.forEach(addon => {
                          if (addon.name) {
                            allAddonNames.add(addon.name);
                          }
                        });
                      }
                    });
                    return Array.from(allAddonNames).sort().map(name => (
                      <MenuItem key={name} value={name}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                          <Typography>{name}</Typography>
                          <Chip
                            label={`${getDishesWithAddon(name).length} dish(es)`}
                            size="small"
                            color="primary"
                            variant="outlined"
                          />
                        </Box>
                      </MenuItem>
                    ));
                  })()}
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="New Addon Name"
                placeholder="Enter new name for the addon"
                value={bulkAddonData.newName}
                onChange={(e) => setBulkAddonData({ ...bulkAddonData, newName: e.target.value })}
                sx={{ mb: 3 }}
                InputProps={{
                  startAdornment: <Typography sx={{ mr: 1, color: 'text.secondary' }}>🔄</Typography>
                }}
              />
            </Grid>
          </Grid>

          {bulkAddonData.oldName && (
            <Box sx={{
              p: 3,
              bgcolor: 'warning.light',
              borderRadius: 2,
              border: '1px solid',
              borderColor: 'warning.main',
              opacity: 0.9
            }}>
              <Typography variant="h6" color="warning.dark" sx={{ fontWeight: 700, mb: 2 }}>
                Preview: Rename "{bulkAddonData.oldName}"
              </Typography>

              <Typography variant="body2" color="warning.dark" sx={{ mb: 2 }}>
                This will rename the addon "{bulkAddonData.oldName}" to "{bulkAddonData.newName || '[New Name]'}" in the following dishes:
              </Typography>

              <Box sx={{ maxHeight: 200, overflowY: 'auto' }}>
                {getDishesWithAddon(bulkAddonData.oldName).map((dish, index) => (
                  <Box key={dish._id} sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    p: 1,
                    mb: 1,
                    bgcolor: 'background.paper',
                    borderRadius: 1,
                    border: '1px solid',
                    borderColor: 'warning.main',
                    opacity: 0.8
                  }}>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {index + 1}. {dish.DishName}
                    </Typography>
                    <Chip
                      label={dish.DishCategory || 'No Category'}
                      size="small"
                      color="primary"
                      variant="outlined"
                    />
                  </Box>
                ))}
              </Box>

              <Typography variant="caption" color="warning.dark" sx={{ display: 'block', mt: 2, fontWeight: 600 }}>
                Total: {getDishesWithAddon(bulkAddonData.oldName).length} dish(es) will be updated
              </Typography>
            </Box>
          )}

          {bulkAddonData.oldName && bulkAddonData.newName && (
            <Box sx={{
              p: 2,
              bgcolor: 'success.light',
              borderRadius: 1,
              border: '1px solid',
              borderColor: 'success.main',
              mt: 2
            }}>
              <Typography variant="body2" color="success.dark" sx={{ fontWeight: 600 }}>
                ✅ Ready to rename "{bulkAddonData.oldName}" to "{bulkAddonData.newName}" across {getDishesWithAddon(bulkAddonData.oldName).length} dish(es)
              </Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 3, pt: 0 }}>
          <Button onClick={handleBulkAddonClose} sx={{ borderRadius: 2, px: 3 }}>
            Cancel
          </Button>
          <Button
            onClick={handleBulkAddonSubmit}
            color="warning"
            variant="contained"
            disabled={!bulkAddonData.oldName || !bulkAddonData.newName}
            sx={{ borderRadius: 2, px: 3, fontWeight: 600 }}
          >
            Rename Addon
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Alldishes;
