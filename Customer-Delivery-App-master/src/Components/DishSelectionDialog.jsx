import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
  Card,
  CardContent,
  Grid,
  FormControl,
  FormControlLabel,
  Radio,
  RadioGroup,
  Checkbox,
  Chip,
  Divider,
  IconButton,
  useTheme,
  useMediaQuery,
  Slide,
  Paper,
  Avatar,
  Badge,
  Fade,
  Zoom
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import CloseIcon from '@mui/icons-material/Close';
import RestaurantIcon from '@mui/icons-material/Restaurant';
import LocalOfferIcon from '@mui/icons-material/LocalOffer';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import { getImageUrl, handleImageError } from '../utils/imageUtils';

// Slide transition for bottom-to-top animation
const Transition = React.forwardRef(function Transition(props, ref) {
  return <Slide direction="up" ref={ref} {...props} />;
});

const DishSelectionDialog = ({ open, onClose, dish, onAddToCart }) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  
  const [selectedVariants, setSelectedVariants] = useState([]);
  const [selectedAddons, setSelectedAddons] = useState([]);
  const [variantQuantities, setVariantQuantities] = useState({});
  const [baseQuantity, setBaseQuantity] = useState(1);

  // Reset state when dialog opens/closes
  React.useEffect(() => {
    if (open && dish) {
      // Do not auto-select any variant
      setSelectedVariants([]);
      setVariantQuantities({});
      setSelectedAddons([]);
      setBaseQuantity(1);
    }
  }, [open, dish?._id]);

  const handleVariantChange = (variant, checked) => {
    if (checked) {
      setSelectedVariants([...selectedVariants, variant]);
      setVariantQuantities(prev => ({ ...prev, [variant.name]: 1 }));
    } else {
      setSelectedVariants(selectedVariants.filter(v => v.name !== variant.name));
      setVariantQuantities(prev => {
        const newQuantities = { ...prev };
        delete newQuantities[variant.name];
        return newQuantities;
      });
    }
  };

  const isVariantSelected = (variant) => {
    return selectedVariants.some(v => v.name === variant.name);
  };

  const handleVariantQuantityChange = (variantName, newQuantity) => {
    if (newQuantity >= 1) {
      setVariantQuantities(prev => ({ ...prev, [variantName]: newQuantity }));
    } else if (newQuantity === 0) {
      // Remove variant if quantity is 0
      setSelectedVariants(prev => prev.filter(v => v.name !== variantName));
      setVariantQuantities(prev => {
        const newQuantities = { ...prev };
        delete newQuantities[variantName];
        return newQuantities;
      });
    }
  };

  const getVariantQuantity = (variantName) => {
    return variantQuantities[variantName] || 0;
  };

  const handleAddonChange = (addon, checked) => {
    if (checked) {
      setSelectedAddons([...selectedAddons, addon]);
    } else {
      setSelectedAddons(selectedAddons.filter(a => a.name !== addon.name));
    }
  };

  const calculateTotalPrice = () => {
    if (!dish) return 0;
    let basePrice = 0;
    
    // Calculate price for each selected variant with its quantity
    selectedVariants.forEach(variant => {
      const quantity = variantQuantities[variant.name] || 1;
      basePrice += variant.price * quantity;
    });
    
    // If no variants selected, use base dish price with quantity
    if (selectedVariants.length === 0) {
      basePrice = dish.DishPrice * baseQuantity;
    }
    
    let addonPrice = selectedAddons.reduce((sum, addon) => sum + addon.price, 0) * (selectedVariants.length > 0 ? 1 : baseQuantity);
    return basePrice + addonPrice;
  };

  const handleAddToCart = () => {
    // Validate that a variant is selected if the dish has variants
    if (dish.hasVariants && selectedVariants.length === 0) {
      alert('Please select at least one size/portion');
      return;
    }

    let cartItems = [];

    // If dish has variants, create cart items for each selected variant
    if (dish.hasVariants && selectedVariants.length > 0) {
      cartItems = selectedVariants.map(variant => {
        const quantity = variantQuantities[variant.name] || 1;
        return {
          ...dish,
          selectedVariant: variant, // Keep single variant for backward compatibility
          selectedVariants: [variant], // Also include new format
          selectedAddons,
          quantity,
          totalPrice: (variant.price + selectedAddons.reduce((sum, a) => sum + a.price, 0)) * quantity,
          cartItemId: `${dish._id}-${variant.name}-${selectedAddons.map(a => a.name).join('-')}-${quantity}`
        };
      });
    } else {
      // If dish has no variants but has addons, create a single cart item
      cartItems = [{
        ...dish,
        selectedVariant: null,
        selectedVariants: [],
        selectedAddons,
        quantity: baseQuantity,
        totalPrice: (dish.DishPrice + selectedAddons.reduce((sum, a) => sum + a.price, 0)) * baseQuantity,
        cartItemId: `${dish._id}-base-${selectedAddons.map(a => a.name).join('-')}-${baseQuantity}`
      }];
    }

    // Add each item to cart
    cartItems.forEach(item => {
      onAddToCart(item);
    });
    
    onClose();
  };

  const isAddonSelected = (addon) => {
    return selectedAddons.some(a => a.name === addon.name);
  };

  if (!dish) return null;

  return (
    <Dialog 
      open={open} 
      onClose={onClose} 
      TransitionComponent={Transition}
      keepMounted
      maxWidth={false}
      fullWidth
      PaperProps={{
        sx: {
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          margin: 0,
          width: '100%',
          maxWidth: '100%',
          borderRadius: '24px 24px 0 0',
          maxHeight: '90vh',
          overflow: 'hidden',
          background: 'linear-gradient(135deg,rgb(0, 76, 255) 0%,rgb(0, 153, 255) 100%)',
          boxShadow: '0 -8px 32px rgba(0,0,0,0.3)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(255,255,255,0.1)',
          zIndex: 2500, // Higher than cart snackbar (2000)
          [theme.breakpoints.down('sm')]: {
            width: '100%',
            maxWidth: '100%',
            left: 0,
            right: 0,
            margin: 0,
            borderRadius: '20px 20px 0 0'
          }
        }
      }}
    >
      {/* Header with dish image and info */}
      <Box sx={{ 
        position: 'relative',
        background: 'linear-gradient(135deg,rgb(0, 76, 255) 0%,rgb(0, 153, 255) 100%)',
        color: 'white',
        p: { xs: 2, sm: 3 },
        pb: 2
      }}>
        {/* Close button */}
        <IconButton 
          onClick={onClose} 
          sx={{ 
            position: 'absolute',
            top: 16,
            right: 16,
            color: 'white',
            bgcolor: 'rgba(255,255,255,0.2)',
            backdropFilter: 'blur(10px)',
            '&:hover': {
              bgcolor: 'rgba(255,255,255,0.3)',
              transform: 'scale(1.1)'
            },
            transition: 'all 0.3s ease'
          }}
        >
          <CloseIcon />
        </IconButton>

        {/* Dish image and details */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 3, mb: 2 }}>
          {dish.DishImage && (
            <Card sx={{ 
              width: 80, 
              height: 80, 
              borderRadius: '16px',
              overflow: 'hidden',
              boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
              border: '3px solid rgba(255,255,255,0.3)'
            }}>
              <img
                src={getImageUrl(dish.DishImage)}
                alt={dish.DishName}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover'
                }}
                onError={(e) => {
                  e.target.style.display = 'none';
                  e.target.parentElement.style.display = 'none';
                }}
              />
            </Card>
          )}
          
          <Box sx={{ flex: 1 }}>
            <Typography variant="h5" sx={{ 
              fontWeight: 700, 
              mb: 1,
              textShadow: '0 2px 4px rgba(0,0,0,0.3)'
            }}>
              {dish.DishName}
            </Typography>
            {dish.DishDescription && (
              <Typography variant="body2" sx={{ 
                opacity: 0.9,
                mb: 1,
                textShadow: '0 1px 2px rgba(0,0,0,0.3)'
              }}>
                {dish.DishDescription}
              </Typography>
            )}
            <Chip
              icon={<RestaurantIcon />}
              label={dish.DishType === 'veg' ? 'Vegetarian' : dish.DishType === 'egg' ? 'Egg' : 'Non-Vegetarian'}
              size="small"
              sx={{ 
                bgcolor: dish.DishType === 'veg' ? 'rgba(76, 175, 80, 0.9)' : 
                        dish.DishType === 'egg' ? 'rgba(255, 152, 0, 0.9)' : 
                        'rgba(244, 67, 54, 0.9)',
                color: 'white',
                fontWeight: 600,
                backdropFilter: 'blur(10px)',
                border: '1px solid rgba(255,255,255,0.2)'
              }}
            />
          </Box>
        </Box>

        {/* Price display */}
        <Box sx={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center',
          bgcolor: 'rgba(255,255,255,0.1)',
          borderRadius: '12px',
          p: { xs: 1.5, sm: 2 },
          backdropFilter: 'blur(10px)',
          border: '1px solid rgba(255,255,255,0.2)',
          flexDirection: { xs: 'column', sm: 'row' },
          gap: { xs: 1, sm: 0 }
        }}>
          <Typography variant="h6" sx={{ fontWeight: 600, color: 'white' }}>
            Base Price
          </Typography>
          <Typography variant="h5" sx={{ 
            fontWeight: 700, 
            color: '#FFD700',
            textShadow: '0 2px 4px rgba(0,0,0,0.3)'
          }}>
            ₹{calculateTotalPrice()}
          </Typography>
        </Box>
      </Box>

      {/* Content */}
      <DialogContent sx={{ 
        p: 0,
        background: 'white',
        maxHeight: '60vh',
        overflow: 'auto'
      }}>
        <Box sx={{ p: 3 }}>
          {/* Variants Section */}
          {dish.hasVariants && dish.variants && dish.variants.length > 0 && (
            <Box sx={{ mb: 4 }}>
              <Typography variant="h6" sx={{ 
                fontWeight: 700, 
                mb: 3,
                color: '#333',
                display: 'flex',
                alignItems: 'center',
                gap: 1
              }}>
                <LocalOfferIcon sx={{ color: '#667eea' }} />
                Choose Size/Portion & Quantity
              </Typography>
              <Grid container spacing={2}>
                {dish.variants.filter(v => v.available).map((variant) => (
                  <Grid item xs={12} sm={6} key={variant.name}>
                    <Box sx={{ 
                      p: 2,
                      borderRadius: '12px',
                      bgcolor: isVariantSelected(variant) ? 
                        'rgba(102, 126, 234, 0.1)' : 'rgba(0,0,0,0.02)',
                      border: '2px solid',
                      borderColor: isVariantSelected(variant) ? 
                        '#667eea' : 'transparent',
                      transition: 'all 0.3s ease',
                      '&:hover': {
                        bgcolor: 'rgba(102, 126, 234, 0.05)',
                        transform: 'translateY(-2px)',
                        boxShadow: '0 4px 12px rgba(102, 126, 234, 0.2)'
                      }
                    }}>
                      {/* Variant Selection */}
                      <FormControlLabel
                        control={
                          <Checkbox
                            checked={isVariantSelected(variant)}
                            onChange={(e) => handleVariantChange(variant, e.target.checked)}
                            sx={{
                              color: '#667eea',
                              '&.Mui-checked': {
                                color: '#667eea',
                              },
                            }}
                          />
                        }
                        label={
                          <Box sx={{ 
                            display: 'flex', 
                            justifyContent: 'space-between', 
                            alignItems: 'center', 
                            width: '100%'
                          }}>
                            <Typography sx={{ fontWeight: 600, color: '#333' }}>
                              {variant.name}
                            </Typography>
                            <Typography variant="h6" sx={{ 
                              fontWeight: 700, 
                              color: '#667eea',
                              bgcolor: 'rgba(102, 126, 234, 0.1)',
                              px: 2,
                              py: 0.5,
                              borderRadius: '8px'
                            }}>
                              ₹{variant.price}
                            </Typography>
                          </Box>
                        }
                        sx={{ 
                          width: '100%',
                          mb: 2,
                          '& .MuiFormControlLabel-label': {
                            width: '100%'
                          }
                        }}
                      />
                      
                      {/* Quantity Controls - Only show if variant is selected */}
                      {isVariantSelected(variant) && (
                        <Box sx={{ 
                          display: 'flex', 
                          alignItems: 'center', 
                          justifyContent: 'center',
                          gap: 2,
                          bgcolor: 'rgba(102, 126, 234, 0.05)',
                          borderRadius: '8px',
                      
                          mt: 1
                        }}>
                          <IconButton
                            onClick={() => handleVariantQuantityChange(variant.name, getVariantQuantity(variant.name) - 1)}
                            disabled={getVariantQuantity(variant.name) <= 1}
                            sx={{ 
                              bgcolor: getVariantQuantity(variant.name) <= 1 ? 'rgba(0,0,0,0.1)' : '#667eea',
                              color: getVariantQuantity(variant.name) <= 1 ? 'rgba(0,0,0,0.3)' : 'white',
                              width: 28,
                              height: 28,
                              '&:hover': {
                                bgcolor: getVariantQuantity(variant.name) <= 1 ? 'rgba(0,0,0,0.1)' : '#5a6fd8',
                                transform: 'scale(1.1)'
                              },
                              transition: 'all 0.3s ease'
                            }}
                          >
                            <RemoveIcon sx={{ fontSize: 14 }} />
                          </IconButton>
                          <Typography variant="h6" sx={{ 
                            fontWeight: 700, 
                            color: '#333',
                            minWidth: 40,
                            textAlign: 'center'
                          }}>
                            {getVariantQuantity(variant.name)}
                          </Typography>
                          <IconButton
                            onClick={() => handleVariantQuantityChange(variant.name, getVariantQuantity(variant.name) + 1)}
                            sx={{ 
                              bgcolor: '#667eea',
                              color: 'white',
                              width: 28,
                              height: 28,
                              '&:hover': {
                                bgcolor: '#5a6fd8',
                                transform: 'scale(1.1)'
                              },
                              transition: 'all 0.3s ease'
                            }}
                          >
                            <AddIcon sx={{ fontSize: 14 }} />
                          </IconButton>
                        </Box>
                      )}
                    </Box>
                  </Grid>
                ))}
              </Grid>
            </Box>
          )}

         
          {/* Quantity Section - Only show for dishes without variants */}
          {!dish.hasVariants && (
            <Box sx={{ mb: 2 }}>
              <Typography variant="h6" sx={{ 
                fontWeight: 700, 
                mb: 3,
                color: '#333',
                display: 'flex',
                alignItems: 'center',
                gap: 1
              }}>
                <ShoppingCartIcon sx={{ color: 'blue' }} />
                Quantity
              </Typography>
              <Box sx={{ 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center',
                gap: 2,
                bgcolor: 'rgba(0, 81, 255, 0.05)',
                borderRadius: '12px',
                p: 2
              }}>
                <IconButton
                  onClick={() => setBaseQuantity(Math.max(1, baseQuantity - 1))}
                  disabled={baseQuantity <= 1}
                  sx={{ 
                    bgcolor: baseQuantity <= 1 ? 'rgba(0,0,0,0.1)' : 'rgb(0, 110, 255)',
                    color: baseQuantity <= 1 ? 'rgba(0,0,0,0.3)' : 'white',
                    width: 40,
                    height: 40,
                    '&:hover': {
                      bgcolor: baseQuantity <= 1 ? 'rgba(0,0,0,0.1)' : 'rgb(0, 110, 255)',
                      transform: 'scale(1.1)'
                    },
                    transition: 'all 0.3s ease'
                  }}
                >
                  <RemoveIcon sx={{ fontSize: 18 }} />
                </IconButton>
                <Typography variant="h5" sx={{ 
                  fontWeight: 700, 
                  color: '#333',
                  minWidth: 50,
                  textAlign: 'center'
                }}>
                  {baseQuantity}
                </Typography>
                <IconButton
                  onClick={() => setBaseQuantity(baseQuantity + 1)}
                  sx={{ 
                    bgcolor: 'rgb(0, 110, 255)',
                    color: 'white',
                    width: 40,
                    height: 40,
                    '&:hover': {
                      bgcolor: 'rgb(0, 110, 255)',
                      transform: 'scale(1.1)'
                    },
                    transition: 'all 0.3s ease'
                  }}
                >
                  <AddIcon sx={{ fontSize: 18 }} />
                </IconButton>
              </Box>
            </Box>
          )}
          {/* Price Summary */}
          <Box sx={{
            bgcolor: 'rgba(102, 126, 234, 0.05)',
            borderRadius: '16px',
            border: '2px solid rgba(102, 126, 234, 0.1)',
            textAlign: 'center'
          }}>
            <Typography variant="h4" sx={{ 
              fontWeight: 700, 
              color: 'rgb(0, 110, 255)',
              mb: 1
            }}>
              ₹{calculateTotalPrice()}
            </Typography>
            <Typography variant="body2" color="rgb(0, 110, 255)" sx={{ mb: 2 }}>
              {selectedVariants.length > 0 && selectedVariants.map(variant => {
                const quantity = getVariantQuantity(variant.name);
                return `${variant.name} (${quantity}×₹${variant.price})`;
              }).join(', ')}
              {selectedVariants.length === 0 && `Base dish (${baseQuantity}×₹${dish.DishPrice})`}
              {selectedAddons.length > 0 && ` + ${selectedAddons.length} addon${selectedAddons.length > 1 ? 's' : ''} (₹${selectedAddons.reduce((sum, a) => sum + a.price, 0)})`}
            </Typography>
          </Box>

           {/* Addons Section */}
           {dish.hasAddons && dish.addons && dish.addons.length > 0 && (
            <Box sx={{ mb: 4 }}>
              <Typography variant="h6" sx={{ 
                fontWeight: 700, 
                mb: 1,
                mt: 1,
                color: '#333',
                display: 'flex',
                alignItems: 'center',
                gap: 1
              }}>
                <AddIcon sx={{ color: 'blue' }} />
                Add Extras
              </Typography>
              <Grid container spacing={2}>
                {dish.addons.filter(a => a.available).map((addon) => (
                  <Grid item xs={12} sm={6} key={addon.name}>
                    <FormControlLabel
                      control={
                        <Checkbox
                          checked={isAddonSelected(addon)}
                          onChange={(e) => handleAddonChange(addon, e.target.checked)}
                          sx={{
                            color: 'blue',
                            '&.Mui-checked': {
                              color: 'blue',
                            },
                          }}
                        />
                      }
                      label={
                        <Box sx={{ 
                          display: 'flex', 
                          justifyContent: 'space-between', 
                          alignItems: 'center', 
                          width: '100%',
                          p: 2,
                          borderRadius: '12px',
                          bgcolor: isAddonSelected(addon) ? 
                            'rgba(102, 126, 234, 0.1)' : 'rgba(0,0,0,0.02)',
                          border: '2px solid',
                          borderColor: isAddonSelected(addon) ? 
                            '#667eea' : 'transparent',
                          transition: 'all 0.3s ease',
                          '&:hover': {
                            bgcolor: 'rgba(102, 126, 234, 0.05)',
                            transform: 'translateY(-2px)',
                            boxShadow: '0 4px 12px rgba(102, 126, 234, 0.2)'
                          }
                        }}>
                          <Typography sx={{ fontWeight: 600, color: '#333' }}>
                            {addon.name}
                          </Typography>
                          <Typography variant="subtitle1" sx={{ 
                            fontWeight: 700, 
                            color: 'blue',
                            bgcolor: 'rgba(102, 126, 234, 0.1)',
                            px: 1.5,
                            py: 0.5,
                            borderRadius: '6px'
                          }}>
                            +₹{addon.price}
                          </Typography>
                        </Box>
                      }
                      sx={{ 
                        width: '100%',
                        '& .MuiFormControlLabel-label': {
                          width: '100%'
                        }
                      }}
                    />
                  </Grid>
                ))}
              </Grid>
            </Box>
          )}

        </Box>
        
      </DialogContent>

      

      {/* Action Buttons */}
      <DialogActions sx={{ 
        p: 3, 
        pt: 2,
        background: 'white',
        borderTop: '1px solid rgba(0,0,0,0.1)'
      }}>
        <Button 
          onClick={onClose} 
          variant="outlined" 
          sx={{ 
            borderRadius: '12px',
            px: 4,
            py: 1.5,
            fontWeight: 600,
            borderColor: 'blue',
            color: 'blue',
            '&:hover': {
              borderColor: 'rgb(0, 110, 255)',
              bgcolor: 'rgba(102, 126, 234, 0.05)',
              transform: 'translateY(-2px)',
              boxShadow: '0 4px 12px rgba(102, 126, 234, 0.2)'
            },
            transition: 'all 0.3s ease'
          }}
        >
          Cancel
        </Button>
        <Button 
          onClick={handleAddToCart} 
          variant="contained" 
          disabled={selectedVariants.length === 0 && dish.hasVariants}
          startIcon={<ShoppingCartIcon />}
          sx={{ 
            borderRadius: '12px',
            px: 4,
            py: 1.5,
            fontWeight: 700,
            fontSize: '1.1rem',
            background: 'linear-gradient(135deg,rgb(0, 76, 255) 0%,rgb(0, 110, 255) 100%)',
            boxShadow: '0 4px 16px rgba(0, 110, 255, 0.4)',
            '&:hover': {
              background: 'linear-gradient(135deg,rgb(0, 76, 255) 0%,rgb(0, 110, 255) 100%)',
              transform: 'translateY(-2px)',
              boxShadow: '0 8px 24px rgba(0, 124, 232, 0.6)'
            },
            '&:disabled': {
              background: 'rgba(0,0,0,0.1)',
              color: 'rgba(0,0,0,0.3)',
              transform: 'none',
              boxShadow: 'none'
            },
            transition: 'all 0.3s ease'
          }}
        >
          Add to Cart - ₹{calculateTotalPrice()}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default DishSelectionDialog; 