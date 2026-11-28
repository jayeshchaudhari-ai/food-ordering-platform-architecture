import { Box, Button, Card, CardActions, CardContent, Grid2, Typography, Snackbar, Alert, IconButton, Collapse, Menu, MenuItem, Fab, Slide } from '@mui/material';
import api from '../utils/axiosConfig';
import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { addItems, decrementQty, incrementQty, toggleCartPopup } from '../ReduxWork/CartSlice';
import GrassIcon from '@mui/icons-material/Grass';
import FastfoodIcon from '@mui/icons-material/Fastfood';
import EggIcon from '@mui/icons-material/Egg';
import { useNavigate } from 'react-router-dom';
import RoomIcon from '@mui/icons-material/Room';
import SearchIcon from '@mui/icons-material/Search';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import Avatar from '@mui/material/Avatar';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import TextField from '@mui/material/TextField';
import { useJsApiLoader, Autocomplete, GoogleMap, Marker } from '@react-google-maps/api';
import CloseIcon from '@mui/icons-material/Close';
import { API_BASE_URL, GOOGLE_MAPS_API_KEY, DEFAULT_LOCATION, CART_DISCOUNT_THRESHOLD, CART_DISCOUNT_PERCENTAGE, MIN_DISCOUNT } from '../config';
import { getImageUrl, handleImageError } from '../utils/imageUtils';
import OptimizedImage from './OptimizedImage';
import slider1 from '../assets/slider1.jpg';
import slider2 from '../assets/slider2.jpg';
import slider3 from '../assets/slider3.jpg';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp';
import RestaurantMenuIcon from '@mui/icons-material/RestaurantMenu';
import LocalOfferIcon from '@mui/icons-material/LocalOffer';
import DeliveryDiningIcon from '@mui/icons-material/DeliveryDining';
import NavigateBeforeIcon from '@mui/icons-material/NavigateBefore';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import DishSelectionDialog from './DishSelectionDialog';
import CompactOrderPopup from './CompactOrderPopup';
import { useSocket } from '../context/SocketContext';
import PhoneIcon from '@mui/icons-material/Phone';
import PersonIcon from '@mui/icons-material/Person';
import FeatureChips from './FeatureChips';
import DirectionsBikeIcon from '@mui/icons-material/DirectionsBike';

const Home = () => {
  const [allDishes, setAllDishes] = useState([]);
  const [banners, setBanners] = useState([]);
  const [snackbarOpen, setSnackbarOpen] = useState(() => {
    // Initialize from localStorage
    const hasItems = localStorage.getItem('cartHasItems') === 'true';
    return hasItems;
  });
  const [addedItem, setAddedItem] = useState(null);
  let dispatcher = useDispatch();
  let navigate = useNavigate();
  const { cartItems, cartTotal } = useSelector((state) => state.cart);
  const [location, setLocation] = useState(() => localStorage.getItem('userLocation') || 'Select your location');
  const [locationDialogOpen, setLocationDialogOpen] = useState(false);
  const [tempLocation, setTempLocation] = useState(location);
  const [search, setSearch] = useState('');
  const { userData } = useSelector((state) => state.user);
  const profileImageKey = `profileImg_${userData?._id}`;
  const [profileImg, setProfileImg] = useState(() => localStorage.getItem(profileImageKey) || '');

  // Socket context for rider updates
  const { orderUpdates } = useSocket();

  // Address management state
  const [userAddresses, setUserAddresses] = useState([]);
  const [selectedAddress, setSelectedAddress] = useState(null);
  const [addressesLoading, setAddressesLoading] = useState(false);

  // Restaurant name - you can make this configurable
  const restaurantName = "New Regal Palace";
  const restaurantTagline = "Feel The Regal Touch!";

  // Update slider state to use banners
  const [currentSlide, setCurrentSlide] = useState(0);
  const handlePrev = () => {
    const totalSlides = banners.length > 0 ? banners.length : 3; // 3 fallback images
    setCurrentSlide((prev) => (prev === 0 ? totalSlides - 1 : prev - 1));
  };
  const handleNext = () => {
    const totalSlides = banners.length > 0 ? banners.length : 3; // 3 fallback images
    setCurrentSlide((prev) => (prev === totalSlides - 1 ? 0 : prev + 1));
  };

  useEffect(() => {
    const interval = setInterval(() => {
      fetch('https://food-app-api-1.onrender.com/ping'); // Replace with your backend URL
    }, 840000); // 14 minutes

    return () => clearInterval(interval); // Clean up on unmount
  }, []);


  // Auto-slide every 3 seconds
  useEffect(() => {
    const totalSlides = banners.length > 0 ? banners.length : 3; // 3 fallback images
    if (totalSlides === 0) return;
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev === totalSlides - 1 ? 0 : prev + 1));
    }, 3000);
    return () => clearInterval(interval);
  }, [banners.length]);

  // Fetch banners
  useEffect(() => {
    const fetchBanners = async () => {
      try {
        console.log("Fetching banners...");
        const result = await api.get('/banners/active');
        console.log("Banner API response:", result.data);
        if (result.data && Array.isArray(result.data)) {
          setBanners(result.data);
          console.log("Banners set:", result.data);
        } else {
          console.log("No banners data or invalid format:", result.data);
          setBanners([]);
        }
      } catch (error) {
        console.error("Error fetching banners:", error);
        setBanners([]);
      }
    };

    fetchBanners();
  }, []);

  // Fetch user addresses
  useEffect(() => {
    const fetchUserAddresses = async () => {
      if (!userData?._id) return;

      try {
        setAddressesLoading(true);
        const response = await api.get(`/addresses/customer/${userData._id}`);
        const addresses = response.data.data || [];
        setUserAddresses(addresses);

        // Set default address if available
        const defaultAddress = addresses.find(addr => addr.isDefault);
        if (defaultAddress) {
          setSelectedAddress(defaultAddress);
          const addressText = `${defaultAddress.addressName} - ${defaultAddress.fullAddress}`;
          setLocation(addressText);
          localStorage.setItem('userLocation', addressText);
        }
      } catch (error) {
        console.error("Error fetching user addresses:", error);
      } finally {
        setAddressesLoading(false);
      }
    };

    fetchUserAddresses();
  }, [userData?._id]);

  // Example discount logic
  const discount = cartTotal > CART_DISCOUNT_THRESHOLD
    ? Math.round(cartTotal * (CART_DISCOUNT_PERCENTAGE / 100))
    : 0;

  // Add new state for categories
  const [categories, setCategories] = useState([]);
  const [expandedCategories, setExpandedCategories] = useState({});
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [anchorEl, setAnchorEl] = useState(null);
  const open = Boolean(anchorEl);

  // Add filter state
  const [selectedFilter, setSelectedFilter] = useState('all'); // 'all', 'veg', 'nonveg', 'egg'

  useEffect(() => {
    const fetchDishes = async () => {
      try {
        const result = await api.get('/dishes', {
          timeout: 5000
        });

        if (result.data && Array.isArray(result.data)) {
          setAllDishes(result.data);
          // Extract unique categories in the order they appear (respecting backend order)
          const categoryOrder = [];
          const seenCategories = new Set();

          result.data.forEach(dish => {
            if (dish.DishCategory && !seenCategories.has(dish.DishCategory)) {
              categoryOrder.push(dish.DishCategory);
              seenCategories.add(dish.DishCategory);
            }
          });

          // Add any uncategorized dishes at the end
          if (result.data.some(dish => !dish.DishCategory)) {
            categoryOrder.push('Uncategorized');
          }

          setCategories(categoryOrder);

          // Initialize expanded state for all categories
          const initialExpanded = {};
          categoryOrder.forEach(cat => {
            initialExpanded[cat] = true;
          });
          setExpandedCategories(initialExpanded);
        } else {
          console.error("Unexpected response format for dishes:", result.data);
          setAllDishes([]);
        }
      } catch (error) {
        console.error("Error fetching dishes:", error);
        setAllDishes([]);
      }
    };

    fetchDishes();
  }, []);

  // Update localStorage when cart items change
  useEffect(() => {
    const hasItems = cartItems.length > 0;
    localStorage.setItem('cartHasItems', hasItems);
    setSnackbarOpen(hasItems);
  }, [cartItems]);

  // Calculate total quantity of items in cart
  const totalQuantity = cartItems.reduce((total, item) => total + item.qty, 0);

  // Calculate total amount including quantity
  const calculateCartTotal = () => {
    return cartItems.reduce((total, item) => total + (item.DishPrice * item.qty), 0);
  };

  const handleAddToCart = (item) => {
    if (!isOutletOpen) {
      setErrorSnackbarOpen(true);
      return;
    }

    // Check if item has variants or addons
    if (item.hasVariants || item.hasAddons) {
      setSelectedDish(item);
      setDishSelectionOpen(true);
    } else {
      // Simple item without variants/addons
      dispatcher(addItems(item));
      setAddedItem(item);
      setSnackbarOpen(true);
      localStorage.setItem('cartHasItems', 'true');
    }
  };

  const handleDishSelectionAddToCart = (cartItem) => {
    if (!isOutletOpen) {
      setErrorSnackbarOpen(true);
      return;
    }
    dispatcher(addItems(cartItem));
    setAddedItem(cartItem);
    setSnackbarOpen(true);
    localStorage.setItem('cartHasItems', 'true');
  };

  const handleSnackbarClose = (event, reason) => {
    if (reason === 'clickaway') return;
    setSnackbarOpen(false);
  };

  // Toggle category expansion
  const toggleCategory = (category) => {
    setExpandedCategories(prev => ({
      ...prev,
      [category]: !prev[category]
    }));
  };

  // Filter dishes based on search, category, availability, and dish type
  const filteredDishes = allDishes
    .filter(item => item.available !== false)
    .filter(item => {
      const searchText = search.trim().toLowerCase();
      if (selectedCategory && item.DishCategory !== selectedCategory) return false;

      // Filter by dish type
      if (selectedFilter !== 'all' && item.DishType?.toLowerCase() !== selectedFilter) return false;

      if (!searchText) return true;
      return (
        item.DishName?.toLowerCase().includes(searchText) ||
        item.DishCategory?.toLowerCase().includes(searchText) ||
        item.DishDescription?.toLowerCase().includes(searchText)
      );
    });

  // Group dishes by category
  const groupedDishes = categories.reduce((acc, category) => {
    acc[category] = filteredDishes.filter(dish => dish.DishCategory === category);
    return acc;
  }, {});

  // Filter categories to only show those with available items
  const filteredCategories = categories.filter(category => {
    const categoryDishes = groupedDishes[category] || [];
    return categoryDishes.length > 0;
  });

  const handleLocationClick = () => {
    if (userData?._id && userAddresses.length > 0) {
      // Show saved addresses dialog
      setLocationDialogOpen(true);
    } else {
      // Navigate to address management if no addresses
      navigate('/profile');
    }
  };

  const handleAddressSelect = (address) => {
    setSelectedAddress(address);
    const addressText = `${address.addressName} - ${address.fullAddress}`;
    setLocation(addressText);
    localStorage.setItem('userLocation', addressText);
    setLocationDialogOpen(false);
  };

  const handleLocationClose = () => setLocationDialogOpen(false);

  // Google Maps API key
  const { isLoaded } = useJsApiLoader({
    googleMapsApiKey: GOOGLE_MAPS_API_KEY,
    libraries: ['places'],
  });

  // Address fields
  const [addressFields, setAddressFields] = React.useState(() => {
    const saved = localStorage.getItem('userAddressFields');
    return saved ? JSON.parse(saved) : {
      plot: '',
      street: '',
      city: '',
      state: '',
      pincode: '',
      lat: DEFAULT_LOCATION.lat,
      lng: DEFAULT_LOCATION.lng,
    };
  });

  // Map state
  const [markerPos, setMarkerPos] = React.useState({ lat: addressFields.lat, lng: addressFields.lng });

  // Geocode helper
  const geocodeLatLng = async (lat, lng) => {
    if (!window.google) return;
    const geocoder = new window.google.maps.Geocoder();
    return new Promise((resolve) => {
      geocoder.geocode({ location: { lat, lng } }, (results, status) => {
        if (status === 'OK' && results[0]) {
          resolve(results[0]);
        } else {
          resolve(null);
        }
      });
    });
  };

  // Detect location
  const handleDetectLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(async (pos) => {
        const { latitude, longitude } = pos.coords;
        setMarkerPos({ lat: latitude, lng: longitude });
        const place = await geocodeLatLng(latitude, longitude);
        if (place) {
          fillAddressFieldsFromPlace(place, latitude, longitude);
        }
      });
    } else {
      alert('Geolocation not supported');
    }
  };

  // Fill address fields from Google Place/Geocode result
  const fillAddressFieldsFromPlace = (place, lat, lng) => {
    const get = (type) => {
      const comp = place.address_components?.find(c => c.types.includes(type));
      return comp ? comp.long_name : '';
    };
    setAddressFields({
      plot: '',
      street: get('route') || get('sublocality') || get('locality'),
      city: get('locality') || get('administrative_area_level_2'),
      state: get('administrative_area_level_1'),
      pincode: get('postal_code'),
      lat,
      lng,
    });
  };

  // On marker drag end
  const handleMarkerDragEnd = async (e) => {
    const lat = e.latLng.lat();
    const lng = e.latLng.lng();
    setMarkerPos({ lat, lng });
    const place = await geocodeLatLng(lat, lng);
    if (place) fillAddressFieldsFromPlace(place, lat, lng);
  };

  // On autocomplete select
  const onLoad = (autoC) => setAutocomplete(autoC);
  const onPlaceChanged = () => {
    if (autocomplete) {
      const place = autocomplete.getPlace();
      if (place && place.geometry && place.geometry.location) {
        const lat = place.geometry.location.lat();
        const lng = place.geometry.location.lng();
        setMarkerPos({ lat, lng });
        fillAddressFieldsFromPlace(place, lat, lng);
      }
    }
  };

  // On manual field change
  const handleFieldChange = (field, value) => {
    setAddressFields(prev => ({ ...prev, [field]: value }));
  };

  // Save address
  const handleLocationSave = () => {
    setLocation(`${addressFields.plot ? addressFields.plot + ', ' : ''}${addressFields.street}, ${addressFields.city}, ${addressFields.state} - ${addressFields.pincode}`);
    localStorage.setItem('userLocation', `${addressFields.plot ? addressFields.plot + ', ' : ''}${addressFields.street}, ${addressFields.city}, ${addressFields.state} - ${addressFields.pincode}`);
    localStorage.setItem('userAddressFields', JSON.stringify(addressFields));
    setLocationDialogOpen(false);
  };

  // State for image preview dialog
  const [imageDialogOpen, setImageDialogOpen] = useState(false);
  const [dialogImageSrc, setDialogImageSrc] = useState('');
  const [dialogImageAlt, setDialogImageAlt] = useState('');

  // State for dish selection dialog
  const [dishSelectionOpen, setDishSelectionOpen] = useState(false);
  const [selectedDish, setSelectedDish] = useState(null);

  // Function to close dish selection dialog
  const handleDishSelectionClose = () => {
    setDishSelectionOpen(false);
    setSelectedDish(null);
  };

  // Function to check if item is in cart and get its quantity
  const getCartItemQty = (itemId) => {
    // For items with variants/addons, we need to check if any variant of this dish is in cart
    const cartItem = cartItems.find(item => {
      if (item.cartItemId) {
        // For items with variants/addons, check if the cartItemId starts with the dish ID
        return item.cartItemId.startsWith(itemId + '-');
      } else {
        // For simple items without variants/addons
        return item._id === itemId;
      }
    });
    return cartItem ? cartItem.qty : 0;
  };

  // Helper function to get the cart item ID for increment/decrement operations
  const getCartItemIdForOperation = (itemId) => {
    const cartItem = cartItems.find(item => {
      if (item.cartItemId) {
        // For items with variants/addons, check if the cartItemId starts with the dish ID
        return item.cartItemId.startsWith(itemId + '-');
      } else {
        // For simple items without variants/addons
        return item._id === itemId;
      }
    });
    return cartItem ? (cartItem.cartItemId || cartItem._id) : null;
  };

  // Helper function to handle increment for items with variants
  const handleIncrement = (itemId) => {
    const cartItemId = getCartItemIdForOperation(itemId);
    if (cartItemId) {
      dispatcher(incrementQty(cartItemId));
    }
  };

  // Helper function to handle decrement for items with variants
  const handleDecrement = (itemId) => {
    const cartItemId = getCartItemIdForOperation(itemId);
    if (cartItemId) {
      dispatcher(decrementQty(cartItemId));
    }
  };

  // Updated toTitleCase function with null check
  const toTitleCase = (str) => {
    if (!str) return ''; // Return empty string if input is null/undefined
    return str
      .toString() // Convert to string in case it's a number
      .toLowerCase()
      .split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  const handleClick = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const scrollToCategory = (categoryId) => {
    const element = document.getElementById(categoryId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      // Expand the category if it's collapsed
      setExpandedCategories(prev => ({
        ...prev,
        [categoryId]: true
      }));
    }
    handleClose();
  };

  const [offers, setOffers] = useState([]);
  const [copiedCode, setCopiedCode] = useState('');

  // Find the best offer (highest discount value, prefer percentage if tie)
  const bestOffer = offers.reduce((best, curr) => {
    if (!best) return curr;
    if (curr.discountType === 'percentage' && best.discountType !== 'percentage') return curr;
    if (curr.discountValue > best.discountValue) return curr;
    return best;
  }, null);

  // Find the best applicable promocode for current cart total
  const bestApplicablePromo = React.useMemo(() => {
    if (!offers.length || cartTotal === 0) return null;

    // Filter promocodes that are applicable to current cart total
    const applicablePromos = offers.filter(promo => {
      // Check if minimum order amount is met
      if (promo.minOrder && cartTotal < promo.minOrder) return false;
      return true;
    });

    if (applicablePromos.length === 0) return null;

    // Find the best promocode (highest discount value, prefer percentage if tie)
    const best = applicablePromos.reduce((best, curr) => {
      if (!best) return curr;
      if (curr.discountType === 'percentage' && best.discountType !== 'percentage') return curr;
      if (curr.discountValue > best.discountValue) return curr;
      return best;
    }, null);

    return best;
  }, [offers, cartTotal]);

  // Calculate potential discount from best applicable promocode
  const potentialDiscount = React.useMemo(() => {
    if (!bestApplicablePromo) return 0;

    let discount = 0;
    if (bestApplicablePromo.discountType === 'percentage') {
      discount = (cartTotal * bestApplicablePromo.discountValue) / 100;
      if (bestApplicablePromo.maxDiscount) {
        discount = Math.min(discount, bestApplicablePromo.maxDiscount);
      }
    } else {
      discount = bestApplicablePromo.discountValue;
    }

    const finalDiscount = Math.min(discount, cartTotal); // Can't discount more than cart total

    return finalDiscount;
  }, [bestApplicablePromo, cartTotal]);

  // Calculate how much more is needed to unlock the best promocode
  const amountNeededToUnlock = React.useMemo(() => {
    if (!bestOffer || bestApplicablePromo) return 0;
    return bestOffer.minOrder ? Math.max(0, bestOffer.minOrder - cartTotal) : 0;
  }, [bestOffer, bestApplicablePromo, cartTotal]);

  // Check if user just unlocked a promocode (for celebration animation)
  const [showCelebration, setShowCelebration] = useState(false);
  const [previousAmountNeeded, setPreviousAmountNeeded] = useState(0);

  useEffect(() => {
    // Check if user just unlocked a promocode
    if (previousAmountNeeded > 0 && amountNeededToUnlock === 0 && bestApplicablePromo) {
      setShowCelebration(true);
      setTimeout(() => setShowCelebration(false), 3000); // Hide after 3 seconds
    }
    setPreviousAmountNeeded(amountNeededToUnlock);
  }, [amountNeededToUnlock, bestApplicablePromo, previousAmountNeeded]);

  useEffect(() => {
    const fetchOffers = async () => {
      try {
        const res = await api.get('/promocodes/public');
        setOffers(res.data.data || []);
      } catch (err) {
        setOffers([]);
      }
    };
    fetchOffers();
  }, []);

  const handleCopy = (code) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(''), 1200);
  };

  // Add state for outlet status
  const [isOutletOpen, setIsOutletOpen] = useState(true);
  const [outletStatusMessage, setOutletStatusMessage] = useState('');
  const [errorSnackbarOpen, setErrorSnackbarOpen] = useState(false);

  // Fetch outlet status on mount
  useEffect(() => {
    api.get('/restaurant-settings/status')
      .then(res => {
        console.log('Restaurant Status Response:', res.data);
        if (res.data && res.data.data) {
          const data = res.data.data;
          let isOpen = true;

          // Robust check for status
          if (data.isOpen !== undefined) {
            isOpen = data.isOpen === true || data.isOpen === 'true';
          } else if (data.available !== undefined) {
            isOpen = data.available === true || data.available === 'true';
          } else if (data.status && data.status.available !== undefined) {
            isOpen = data.status.available === true || data.status.available === 'true';
          }

          setIsOutletOpen(isOpen);

          // Get message
          const message = data.message || data.status?.message || 'Restaurant is currently closed.';
          setOutletStatusMessage(message);
        }
      })
      .catch(() => {
        // If API fails, default to open or closed? 
        // Safer to default to open if it's just a network glitch, or handle gracefully.
        // But here we'll assume if we can't reach server, we might have issues.
        // Let's keep existing logic but maybe be less aggressive if it fails?
        // actually, if it fails, we probably shouldn't block unless we are sure.
        // But the original code set it to false. Let's stick to that for safety.
        setIsOutletOpen(false);
        setOutletStatusMessage('Outlet is currently unserviceable.');
        setIsOutletOpen(false);
        setOutletStatusMessage('Outlet is currently unserviceable.');
      });
  }, []);

  // Random funny messages for closed state
  const closedMessage = React.useMemo(() => {
    const messages = [
      {emoji: '🍽️', title: 'Currently Closed Under Maintainance !', sub: 'We are preparing to serve you Better !We\'ll be back to serve you soon!',  },
      // {emoji: '🍽️', title: 'Currently Closed! We are preparing to serve you!', sub: 'Check Our Operating Hours! We\'ll be back to serve you soon!',  }

    ];
    return messages[Math.floor(Math.random() * messages.length)];
  }, [isOutletOpen]); // Re-roll when open status changes (or on mount/refresh)

  return (
    <Box sx={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg,rgb(255, 255, 255) 0%,rgb(255, 255, 255) 100%)',
      pb: { xs: 10, sm: 0 },
      position: 'relative',
      overflowX: 'clip',
      width: '100%',
      maxWidth: '100vw'
    }}>
      {/* Professional Outlet Closed Banner (Mobile App Style) */}
      <Slide direction="up" in={!isOutletOpen} mountOnEnter unmountOnExit>
        <Box sx={{
          position: 'fixed',
          bottom: { xs: 85, md: 30 }, // Above bottom nav on mobile
          left: 0,
          right: 0,
          mx: 'auto',
          width: '90%',
          maxWidth: 450,
          background: 'rgba(28, 28, 30, 0.85)',
          backdropFilter: 'blur(16px)',
          borderRadius: 4,
          p: 2,
          display: 'flex',
          alignItems: 'center',
          gap: 2,
          boxShadow: '0 12px 40px rgba(0,0,0,0.4)',
          zIndex: 9999,
          border: '1px solid rgba(255,255,255,0.08)',
        }}>
          <Box sx={{ 
            bgcolor: 'rgba(255, 69, 58, 0.15)', 
            p: 1.5, 
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#ff453a'
          }}>
            <span style={{ fontSize: '24px', lineHeight: 1 }}>💤</span>
          </Box>
          <Box sx={{ flex: 1 }}>
            <Typography variant="subtitle1" sx={{ color: '#fff', fontWeight: 800, lineHeight: 1.2, mb: 0.5, letterSpacing: '0.3px' }}>
              {outletStatusMessage || 'Currently Unserviceable'}
            </Typography>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)', fontWeight: 500, lineHeight: 1.4, display: 'block' }}>
              We're closed right now. You can still browse our menu, but ordering is disabled.
            </Typography>
          </Box>
        </Box>
      </Slide>
      {/* Restaurant Header */}
      <Box sx={{
        position: 'sticky',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 1100,
        background: 'rgba(255, 255, 255, 0.95)',
        backdropFilter: 'blur(10px)',
        borderBottom: '1px solid rgba(0,0,0,0.05)',
        px: { xs: 2, sm: 3 },
        py: 1.5,
        width: '100%',
        boxShadow: '0 4px 30px rgba(0, 0, 0, 0.03)',
      }}>
        <Box sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          maxWidth: 1200,
          mx: 'auto',
          gap: 2
        }}>
          {/* Location Selector */}
          <Box sx={{
            flex: 1,
            minWidth: 0,
            display: 'flex',
            flexDirection: 'column'
          }}>
            <Box sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 0.5,
              cursor: 'pointer',
              mb: 0.5
            }} onClick={handleLocationClick}>
              <RoomIcon sx={{ color: '#2469ffff', fontSize: 20 }} />
              <Typography sx={{
                fontWeight: 700,
                fontSize: { xs: 16, sm: 18 },
                color: '#333',
                display: 'flex',
                alignItems: 'center',
                gap: 0.5
              }}>
                {restaurantName}
                <KeyboardArrowDownIcon sx={{ fontSize: 20, color: '#666' }} />
              </Typography>
            </Box>
            <Typography sx={{
              color: '#666',
              fontSize: 12,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              maxWidth: '100%'
            }}>
              {addressesLoading ? 'Loading...' : location}
            </Typography>
          </Box>

          {/* Profile Icon */}
          <Box
            sx={{
              width: 40,
              height: 40,
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              bgcolor: '#f5f5f5',
              transition: 'all 0.2s',
              '&:hover': {
                bgcolor: '#e0e0e0',
                transform: 'scale(1.05)'
              }
            }}
            onClick={() => navigate('/profile')}
          >
            {profileImg ? (
              <Avatar src={profileImg} sx={{ width: 40, height: 40 }} />
            ) : (
              <Avatar sx={{
                width: 40,
                height: 40,
                bgcolor: '#1976d2',
                fontSize: 16,
                fontWeight: 700,
                color: '#fff'
              }}>
                {userData?.CustomerName?.[0]?.toUpperCase() || <PersonIcon />}
              </Avatar>
            )}
          </Box>
        </Box>
      </Box>

      {/* Image Slider */}
      <Box sx={{
        position: 'relative',
        width: '100%',
        maxWidth: 1200,
        aspectRatio: '16/9',
        mx: 'auto',
        mb: 4,
        px: { xs: 2, sm: 3 },
        boxSizing: 'border-box'
      }}>
        <Box sx={{
          width: '100%',
          height: '100%',
          borderRadius: 4,
          overflow: 'hidden',
          position: 'relative',
          boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
        }}>
          {banners.length > 0 ? (
            <>
              <OptimizedImage
                src={banners[currentSlide]?.image}
                alt={banners[currentSlide]?.title || 'Banner'}
                useCase="banner"
                lazy={false}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  transition: 'transform 0.5s ease-in-out'
                }}
              />
              {(banners[currentSlide]?.title || banners[currentSlide]?.description) && (
                <Box sx={{
                  position: 'absolute',
                  bottom: 0,
                  left: 0,
                  right: 0,
                  background: 'linear-gradient(to top, rgba(0,0,0,0.8) 0%, transparent 100%)',
                  color: 'white',
                  p: 3,
                  pt: 6
                }}>
                  {banners[currentSlide]?.title && (
                    <Typography variant="h5" sx={{ fontWeight: 700, mb: 0.5 }}>
                      {banners[currentSlide]?.title}
                    </Typography>
                  )}
                  {banners[currentSlide]?.description && (
                    <Typography variant="body2" sx={{ opacity: 0.9 }}>
                      {banners[currentSlide]?.description}
                    </Typography>
                  )}
                </Box>
              )}
            </>
          ) : (
            <Box
              component="img"
              src={currentSlide === 0 ? slider1 : currentSlide === 1 ? slider2 : slider3}
              sx={{
                width: '100%',
                height: '100%',
                objectFit: 'cover'
              }}
            />
          )}

          {/* Navigation Dots */}
          {/* <Box sx={{
            position: 'absolute',
            bottom: 16,
            left: '50%',
            transform: 'translateX(-50%)',
            display: 'flex',
            gap: 1,
            zIndex: 2
          }}>
            {(banners.length > 0 ? banners : [0, 1, 2]).map((_, index) => (
              <Box
                key={index}
                onClick={() => setCurrentSlide(index)}
                sx={{
                  width: index === currentSlide ? 24 : 8,
                  height: 8,
                  borderRadius: 4,
                  bgcolor: index === currentSlide ? '#2469ffff' : 'rgba(255,255,255,0.5)',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease'
                }}
              />
            ))}
          </Box> */}
        </Box>
      </Box>
      <FeatureChips />

      {/* Offers Section */}
      {offers.length > 0 && (
        <Box sx={{ mb: 4 }}>
          <Typography variant="h6" sx={{ px: { xs: 2, sm: 3 }, mb: 2, fontWeight: 800, color: '#333' }}>
            Offers for you
          </Typography>
          <Box
            className="hide-scrollbar"
            sx={{
              display: 'flex',
              gap: 2,
              overflowX: 'auto',
              px: { xs: 2, sm: 3 },
              pb: 2
            }}
          >
            {offers.map((offer) => (
              <Box
                key={offer._id}
                sx={{
                  minWidth: 280,
                  bgcolor: '#fff',
                  borderRadius: 3,
                  p: 2,
                  border: '1px solid #e0e0e0',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 2,
                  position: 'relative',
                  overflow: 'hidden',
                  boxShadow: '0 2px 12px rgba(0,0,0,0.05)',
                  '&::before': {
                    content: '""',
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    bottom: 0,
                    width: 6,
                    bgcolor: '#2469ffff'
                  }
                }}
              >
                <Box sx={{
                  width: 48,
                  height: 48,
                  borderRadius: '50%',
                  bgcolor: 'rgba(255, 64, 129, 0.1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#2469ffff'
                }}>
                  <LocalOfferIcon />
                </Box>
                <Box sx={{ flex: 1 }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#333' }}>
                    {offer.discountType === 'percentage' ? `${offer.discountValue}% OFF` : `₹${offer.discountValue} OFF`}
                  </Typography>
                  <Typography variant="caption" sx={{ color: '#666', display: 'block', mb: 0.5 }}>
                    Use code <Box component="span" sx={{ fontWeight: 700, color: '#333' }}>{offer.promoCode}</Box>
                  </Typography>
                </Box>
                <Button
                  size="small"
                  onClick={() => handleCopy(offer.promoCode)}
                  sx={{
                    minWidth: 'auto',
                    color: copiedCode === offer.promoCode ? '#4caf50' : '#2469ffff',
                    fontWeight: 700
                  }}
                >
                  {copiedCode === offer.promoCode ? 'COPIED' : 'COPY'}
                </Button>
              </Box>
            ))}
          </Box>
        </Box>
      )}

      {/* Search Bar */}
      {/* Search Bar */}
      <Box sx={{
        position: 'sticky',
        top: 68, // Below header
        zIndex: 1000,
        bgcolor: '#fff',
        pb: 2,
        pt: 1,
        px: { xs: 2, sm: 3 }
      }}>
        <Box sx={{
          width: '100%',
          maxWidth: 800,
          mx: 'auto',
          display: 'flex',
          alignItems: 'center',
          bgcolor: '#f5f5f5',
          borderRadius: 3,
          px: 2,
          py: 1.5,
          boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.02)',
          border: '1px solid transparent',
          transition: 'all 0.2s',
          '&:focus-within': {
            bgcolor: '#fff',
            boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
            borderColor: '#e0e0e0'
          }
        }}>
          <SearchIcon sx={{ color: '#2469ffff', mr: 1.5 }} />
          <input
            type="text"
            placeholder='Search for dishes, cuisines...'
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{
              border: 'none',
              outline: 'none',
              fontSize: '16px',
              flex: 1,
              background: 'transparent',
              color: '#333',
              fontWeight: 500,
              width: '100%',
              fontFamily: 'inherit'
            }}
          />
          {search && (
            <IconButton
              size="small"
              onClick={() => setSearch('')}
              sx={{ color: '#999' }}
            >
              <CloseIcon fontSize="small" />
            </IconButton>
          )}
        </Box>
      </Box>

      {/* Horizontal Category Scroll */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="h6" sx={{ px: { xs: 2, sm: 3 }, mb: 2, fontWeight: 800, color: '#333' }}>
          What's on your mind?
        </Typography>
        <Box
          className="hide-scrollbar"
          sx={{
            display: 'flex',
            gap: 3,
            overflowX: 'auto',
            px: { xs: 2, sm: 3 },
            pb: 1,
            textAlign: 'center'
          }}
        >
          {categories.map((category) => (
            <Box
              key={category}
              onClick={() => scrollToCategory(category)}
              sx={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 1,
                cursor: 'pointer',
                minWidth: 80
              }}
            >
              <Box sx={{
                width: 70,
                height: 70,
                borderRadius: '50%',
                bgcolor: '#f5f5f5',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
                border: selectedCategory === category ? '2px solid #2469ffff' : 'none',
                transition: 'all 0.2s'
              }}>
                {groupedDishes[category]?.find(d => d.DishImage)?.DishImage ? (
                  <OptimizedImage
                    src={groupedDishes[category].find(d => d.DishImage).DishImage}
                    alt={category}
                    useCase="dish"
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover'
                    }}
                  />
                ) : (
                  <Typography variant="h4" sx={{ color: '#ccc' }}>
                    {category.charAt(0).toUpperCase()}
                  </Typography>
                )}
              </Box>
              <Typography variant="caption" sx={{
                fontWeight: 600,
                color: '#333',
                textAlign: 'center',
                fontSize: 12,
                maxWidth: 80,
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
                lineHeight: 1.2
              }}>
                {toTitleCase(category)}
              </Typography>
            </Box>
          ))}
        </Box>
      </Box>

      {/* Filter Toggle Buttons */}
      <Box sx={{
        width: '100%',
        maxWidth: { xs: '100%', sm: 600 },
        mx: 'auto',
        px: { xs: 2, sm: 2, md: 3 },
        mb: { xs: 2, sm: 3 },
        overflowX: 'hidden',
        boxSizing: 'border-box',
        left: 0,
        right: 0
      }}>
        <Box sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          flexWrap: 'wrap'
        }}>
          {/* All Filter */}
          <Box
            onClick={() => setSelectedFilter('all')}
            sx={{
              px: 2,
              py: 0.8,
              borderRadius: 8,
              bgcolor: selectedFilter === 'all' ? '#333' : '#f5f5f5',
              color: selectedFilter === 'all' ? '#fff' : '#666',
              fontWeight: 600,
              fontSize: 14,
              cursor: 'pointer',
              border: '1px solid',
              borderColor: selectedFilter === 'all' ? '#333' : '#e0e0e0',
              transition: 'all 0.2s'
            }}
          >
            All
          </Box>

          {/* Veg Filter */}
          <Box
            onClick={() => setSelectedFilter('veg')}
            sx={{
              px: 2,
              py: 0.8,
              borderRadius: 8,
              bgcolor: selectedFilter === 'veg' ? '#e8f5e9' : '#f5f5f5',
              color: selectedFilter === 'veg' ? '#2e7d32' : '#666',
              fontWeight: 600,
              fontSize: 14,
              cursor: 'pointer',
              border: '1px solid',
              borderColor: selectedFilter === 'veg' ? '#2e7d32' : '#e0e0e0',
              display: 'flex',
              alignItems: 'center',
              gap: 0.5,
              transition: 'all 0.2s'
            }}
          >
            <GrassIcon sx={{ fontSize: 16 }} /> Veg
          </Box>

          {/* Non-Veg Filter */}
          <Box
            onClick={() => setSelectedFilter('nonveg')}
            sx={{
              px: 2,
              py: 0.8,
              borderRadius: 8,
              bgcolor: selectedFilter === 'nonveg' ? '#ffebee' : '#f5f5f5',
              color: selectedFilter === 'nonveg' ? '#c62828' : '#666',
              fontWeight: 600,
              fontSize: 14,
              cursor: 'pointer',
              border: '1px solid',
              borderColor: selectedFilter === 'nonveg' ? '#c62828' : '#e0e0e0',
              display: 'flex',
              alignItems: 'center',
              gap: 0.5,
              transition: 'all 0.2s'
            }}
          >
            <FastfoodIcon sx={{ fontSize: 16 }} /> Non-Veg
          </Box>

          {/* Egg Filter */}
          <Box
            onClick={() => setSelectedFilter('egg')}
            sx={{
              px: 2,
              py: 0.8,
              borderRadius: 8,
              bgcolor: selectedFilter === 'egg' ? '#fff8e1' : '#f5f5f5',
              color: selectedFilter === 'egg' ? '#f57f17' : '#666',
              fontWeight: 600,
              fontSize: 14,
              cursor: 'pointer',
              border: '1px solid',
              borderColor: selectedFilter === 'egg' ? '#f57f17' : '#e0e0e0',
              display: 'flex',
              alignItems: 'center',
              gap: 0.5,
              transition: 'all 0.2s'
            }}
          >
            <EggIcon sx={{ fontSize: 16 }} /> Egg
          </Box>
        </Box>
      </Box>

      {/* Category List */}
      <Box sx={{ px: { xs: 2, sm: 3 }, pb: { xs: 12, sm: 12 }, maxWidth: 600, mx: 'auto' }}>
        {filteredCategories.length === 0 ? (
          <Box sx={{
            textAlign: 'center',
            py: 8,
            px: 2
          }}>
            <Typography variant="h6" sx={{
              color: '#666',
              mb: 2,
              fontWeight: 600
            }}>
              {search.trim() ? 'No items found' : 'No items available'}
            </Typography>
            <Typography variant="body2" sx={{
              color: '#888',
              mb: 3
            }}>
              {search.trim()
                ? `No dishes match "${search}" in any category`
                : 'There are currently no dishes available'
              }
            </Typography>
            {search.trim() && (
              <Button
                variant="outlined"
                onClick={() => setSearch('')}
                sx={{
                  borderRadius: 2,
                  textTransform: 'none',
                  fontWeight: 600
                }}
              >
                Clear Search
              </Button>
            )}
          </Box>
        ) : (
          filteredCategories.map((category) => (
            <Box key={category} id={category} sx={{ mb: 1.5 }}>
              {/* Category Header */}
              <Box
                onClick={() => toggleCategory(category)}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  cursor: 'pointer',
                  mb: 1,
                  '&:hover': {
                    opacity: 0.8
                  }
                }}
              >
                <Typography
                  variant="h6"
                  sx={{
                    fontSize: 20,
                    fontWeight: 600,
                    color: '#1976d2',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1
                  }}
                >
                  {toTitleCase(category)}
                  {groupedDishes[category]?.length > 0 && (
                    <Typography
                      component="span"
                      sx={{
                        fontSize: 15,
                        color: '#666',
                        fontWeight: 500
                      }}
                    >
                      ({groupedDishes[category].length})
                    </Typography>
                  )}
                </Typography>
                {expandedCategories[category] ?
                  <KeyboardArrowUpIcon sx={{ color: '#1976d2' }} /> :
                  <KeyboardArrowDownIcon sx={{ color: '#1976d2' }} />
                }
              </Box>

              {/* Category Items */}
              <Collapse in={expandedCategories[category]}>
                <Grid2 container direction="column" spacing={1}>
                  {groupedDishes[category]?.map((item) => (
                    <Grid2 item xs={12} key={item._id}>
                      <Card sx={{
                        display: 'flex',
                        flexDirection: 'row',
                        alignItems: 'flex-start',
                        borderRadius: 4,
                        boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                        background: '#fff',
                        p: 2,
                        minHeight: 140,
                        position: 'relative',
                        overflow: 'visible',
                        transition: 'all 0.2s',
                        border: '1px solid #f0f0f0',
                        '&:hover': {
                          boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                          transform: 'translateY(-2px)'
                        }
                      }}>
                        {/* Details Section */}
                        <Box sx={{
                          flex: 1,
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'flex-start',
                          pr: 2
                        }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                            <Box sx={{
                              width: 16,
                              height: 16,
                              border: '1px solid',
                              borderColor: item.DishType.toLowerCase() === 'veg' ? '#43a047' : item.DishType.toLowerCase() === 'nonveg' ? '#d32f2f' : '#ffb300',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              p: 0.25
                            }}>
                              <Box sx={{
                                width: 8,
                                height: 8,
                                borderRadius: '50%',
                                bgcolor: item.DishType.toLowerCase() === 'veg' ? '#43a047' : item.DishType.toLowerCase() === 'nonveg' ? '#d32f2f' : '#ffb300',
                              }} />
                            </Box>
                            {item.isBestseller && (
                              <Box sx={{
                                ml: 1,
                                bgcolor: '#ff9800',
                                color: '#fff',
                                fontSize: 10,
                                fontWeight: 700,
                                px: 0.8,
                                py: 0.2,
                                borderRadius: 1,
                                textTransform: 'uppercase'
                              }}>
                                Bestseller
                              </Box>
                            )}
                          </Box>

                          <Typography variant="h6" sx={{
                            fontWeight: 700,
                            color: '#333',
                            mb: 0.5,
                            fontSize: 17,
                            lineHeight: 1.3
                          }}>
                            {toTitleCase(item.DishName)}
                          </Typography>

                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                            <Typography variant="subtitle1" sx={{
                              color: '#333',
                              fontWeight: 700,
                              fontSize: 16
                            }}>
                              ₹{item.DishPrice}
                            </Typography>
                            {item.OldPrice && (
                              <Typography variant="body2" sx={{
                                color: '#999',
                                textDecoration: 'line-through',
                                fontSize: 13
                              }}>
                                ₹{item.OldPrice}
                              </Typography>
                            )}
                          </Box>

                          <Typography variant="body2" sx={{
                            color: '#888',
                            fontSize: 13,
                            lineHeight: 1.5,
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden'
                          }}>
                            {toTitleCase(item.DishDescription)}
                          </Typography>
                        </Box>

                        {/* Image + ADD Section */}
                        <Box sx={{
                          width: item.DishImage ? 140 : 'auto',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          position: 'relative',
                          alignSelf: item.DishImage ? 'flex-start' : 'center',
                          ml: item.DishImage ? 0 : 2
                        }}>
                          {item.DishImage && (
                            <Box sx={{
                              width: 140,
                              height: 130,
                              borderRadius: 3,
                              overflow: 'hidden',
                              position: 'relative',
                              bgcolor: '#f5f5f5'
                            }}>
                              <OptimizedImage
                                src={item.DishImage}
                                alt={item.DishName}
                                useCase="dish"
                                style={{
                                  width: '100%',
                                  height: '100%',
                                  objectFit: 'cover'
                                }}
                                onClick={() => {
                                  setDialogImageSrc(getImageUrl(item.DishImage));
                                  setDialogImageAlt(item.DishName.toUpperCase());
                                  setImageDialogOpen(true);
                                }}
                              />
                            </Box>
                          )}

                          <Box sx={{
                            position: item.DishImage ? 'absolute' : 'static',
                            bottom: item.DishImage ? -10 : 'auto',
                            left: item.DishImage ? '50%' : 'auto',
                            transform: item.DishImage ? 'translateX(-50%)' : 'none',
                            width: item.DishImage ? '85%' : 120,
                            zIndex: 2
                          }}>
                            {getCartItemQty(item._id) === 0 ? (
                              <Button
                                variant="contained"
                                onClick={() => handleAddToCart(item)}
                                fullWidth
                                sx={{
                                  borderRadius: 2,
                                  fontWeight: 800,
                                  bgcolor: '#fff',
                                  color: '#1976d2',
                                  textTransform: 'uppercase',
                                  boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                                  fontSize: 14,
                                  py: 0.8,
                                  border: '1px solid #e0e0e0',
                                  '&:hover': {
                                    bgcolor: '#f5f5f5',
                                    boxShadow: '0 4px 12px rgba(0,0,0,0.2)'
                                  }
                                }}
                                disabled={!isOutletOpen}
                              >
                                ADD
                              </Button>
                            ) : (
                              <Box sx={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                bgcolor: '#1976d2',
                                borderRadius: 2,
                                px: 1,
                                py: 0.5,
                                width: '100%',
                                boxShadow: '0 2px 8px rgba(0,0,0,0.2)'
                              }}>
                                <IconButton
                                  size="small"
                                  onClick={() => handleDecrement(item._id)}
                                  sx={{ color: '#fff', p: 0.5 }}
                                >
                                  <RemoveIcon sx={{ fontSize: 16 }} />
                                </IconButton>
                                <Typography sx={{ color: '#fff', fontWeight: 700, fontSize: 14 }}>
                                  {getCartItemQty(item._id)}
                                </Typography>
                                <IconButton
                                  size="small"
                                  onClick={() => handleIncrement(item._id)}
                                  sx={{ color: '#fff', p: 0.5 }}
                                >
                                  <AddIcon sx={{ fontSize: 16 }} />
                                </IconButton>
                              </Box>
                            )}
                          </Box>

                          {(item.hasVariants || item.hasAddons) && (
                            <Typography variant="caption" sx={{
                              color: '#888',
                              fontSize: 10,
                              mt: 2,
                              fontWeight: 500
                            }}>
                              Customizable
                            </Typography>
                          )}
                        </Box>
                      </Card>

                    </Grid2>
                  ))}
                </Grid2>
              </Collapse>
            </Box>
          ))
        )}

        {/* Menu Disclaimers */}
        <Box sx={{ mt: 6, mb: 12, pt: 4, borderTop: '1px solid rgba(0,0,0,0.05)', textAlign: 'center' }}>
          <Typography variant="body2" sx={{ color: '#777', fontStyle: 'italic', mb: 1 }}>
            * Prices are exclusive of Packaging charges and GST.
          </Typography>
        </Box>
      </Box>

      {/* Floating Category Menu Button */}
      <Fab
        sx={{
          position: 'fixed',
          right: { xs: 16, sm: 24 },
          bottom: { xs: 90, sm: 24 }, // Higher on mobile to avoid cart bar
          zIndex: 1000,
          bgcolor: 'rgba(33, 33, 33, 0.95)',
          color: '#fff',
          '&:hover': {
            bgcolor: 'rgba(66, 66, 66, 0.95)',
            boxShadow: '0 6px 16px rgba(0,0,0,0.3)',
          },
          transition: 'all 0.2s ease',
          '&:active': {
            transform: 'scale(0.95)',
            bgcolor: 'rgba(97, 97, 97, 0.95)',
          },
          boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
          backdropFilter: 'blur(8px)',
        }}
        aria-label="categories"
        onClick={handleClick}
      >
        <RestaurantMenuIcon sx={{ fontSize: 22 }} />
      </Fab>

      {/* Category Menu */}
      <Menu
        id="category-menu"
        anchorEl={anchorEl}
        open={open}
        onClose={handleClose}
        MenuListProps={{
          'aria-labelledby': 'category-button',
        }}
        PaperProps={{
          elevation: 3,
          sx: {
            mt: 1,
            maxHeight: { xs: '70vh', sm: '60vh' },
            width: { xs: '94vw', sm: 280 },
            maxWidth: { xs: 'calc(100vw - 32px)', sm: 'none' },
            borderRadius: 2,
            mx: { xs: 2, sm: 0 },
            bgcolor: 'rgba(33, 33, 33, 0.97)',
            backdropFilter: 'blur(8px)',
            color: '#fff',
            '& .MuiMenuItem-root': {
              py: { xs: 1.5, sm: 1 },
              px: 2,
              gap: 1.5,
              borderRadius: 1,
              mx: 0.5,
              my: 0.25,
              color: '#fff',
              '&:hover': {
                bgcolor: 'rgba(255, 255, 255, 0.1)',
              }
            }
          }
        }}
        anchorOrigin={{
          vertical: 'top',
          horizontal: 'right',
        }}
        transformOrigin={{
          vertical: 'bottom',
          horizontal: 'right',
        }}
      >
        {filteredCategories.length === 0 ? (
          <MenuItem disabled sx={{
            textAlign: 'center',
            color: 'rgba(255,255,255,0.6)',
            fontStyle: 'italic'
          }}>
            <Typography sx={{ fontSize: { xs: 14, sm: 'inherit' } }}>
              {search.trim() ? 'No categories found' : 'No items available'}
            </Typography>
          </MenuItem>
        ) : (
          filteredCategories.map((category) => (
            <MenuItem
              key={category}
              onClick={() => scrollToCategory(category)}
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: { xs: 15, sm: 'inherit' }
              }}
            >
              <Typography sx={{
                fontWeight: 500,
                fontSize: { xs: 15, sm: 'inherit' },
                color: 'inherit'
              }}>
                {toTitleCase(category)}
              </Typography>
              {groupedDishes[category]?.length > 0 && (
                <Typography
                  component="span"
                  sx={{
                    fontSize: { xs: 12, sm: 13 },
                    color: 'rgba(255,255,255,0.7)',
                    bgcolor: 'rgba(255,255,255,0.1)',
                    px: 1,
                    py: 0.25,
                    borderRadius: 1
                  }}
                >
                  {groupedDishes[category].length}
                </Typography>
              )}
            </MenuItem>
          ))
        )}
      </Menu>

      {/* Cart Snackbar */}
      {
        snackbarOpen && totalQuantity > 0 && !dishSelectionOpen && (
          <Box
            sx={{
              position: 'fixed',
              left: 0,
              right: 0,
              bottom: 0,
              width: '100%',
              background: 'linear-gradient(135deg,rgb(0, 76, 255) 0%,rgb(0, 153, 255) 100%)',
              color: '#fff',
              zIndex: 2000,
              px: { xs: 0, sm: 0 },
              py: { xs: 1.2, sm: 1.5 },
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              boxShadow: '0 -2px 12px rgba(25,118,210,0.15)',
              borderTopLeftRadius: { xs: 16, sm: 24 },
              borderTopRightRadius: { xs: 16, sm: 24 },
              maxWidth: { xs: '100vw', sm: '100%' },
              margin: '0 auto'
            }}
          >
            <Box sx={{
              width: '100%',
              maxWidth: 480,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              px: 2,
              mx: 'auto'
            }}>
              <Box sx={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <Typography variant="subtitle1" sx={{
                  fontWeight: 800,
                  fontSize: { xs: 16, sm: 18 },
                  letterSpacing: 0.5,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1
                }}>
                  {totalQuantity} Item{totalQuantity > 1 ? 's' : ''}
                  <span style={{ fontSize: 20 }}>&#8594;</span>
                </Typography>
              </Box>
              <Box sx={{ flexShrink: 0 }}>
                <Button
                  variant="text"
                  sx={{
                    color: '#fff',
                    fontWeight: 800,
                    fontSize: { xs: 15, sm: 16 },
                    px: 2,
                    textTransform: 'uppercase',
                    mr: 2,
                    letterSpacing: 1,
                    borderRadius: 3,
                    whiteSpace: 'nowrap',
                    '&:hover': { bgcolor: 'rgba(255,255,255,0.08)' },
                  }}
                  onClick={() => {
                    setSnackbarOpen(false);
                    navigate('/Cart');
                  }}
                >
                  Go to Cart
                </Button>
              </Box>
            </Box>
            <Box sx={{
              color: '#fff',
              opacity: 0.95,
              fontWeight: 500,
              fontSize: { xs: 13, sm: 15 },
              mt: 0.5,
              textAlign: 'center',
              px: 2,
              width: '100%',
              maxWidth: 480,
              position: 'relative',
              overflow: 'hidden'
            }}>
              {showCelebration && (
                <Box sx={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  background: 'linear-gradient(45deg, #ffd700, #ffed4e, #ffd700)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  zIndex: 10,
                  animation: 'celebration 3s ease-in-out',
                  '@keyframes celebration': {
                    '0%': {
                      transform: 'scale(0) rotate(0deg)',
                      opacity: 0
                    },
                    '20%': {
                      transform: 'scale(1.2) rotate(5deg)',
                      opacity: 1
                    },
                    '40%': {
                      transform: 'scale(1) rotate(-5deg)',
                      opacity: 1
                    },
                    '60%': {
                      transform: 'scale(1.1) rotate(3deg)',
                      opacity: 1
                    },
                    '80%': {
                      transform: 'scale(1) rotate(-2deg)',
                      opacity: 0.8
                    },
                    '100%': {
                      transform: 'scale(0) rotate(0deg)',
                      opacity: 0
                    }
                  }
                }}>
                  <Box sx={{ textAlign: 'center', color: '#333' }}>
                    <Typography sx={{
                      fontWeight: 800,
                      fontSize: { xs: 16, sm: 18 },
                      mb: 1,
                      animation: 'bounce 0.6s ease-in-out 0.3s both'
                    }}>
                      🎉 PROMOCODE UNLOCKED! 🎉
                    </Typography>
                    <Typography sx={{
                      fontWeight: 700,
                      fontSize: { xs: 14, sm: 16 },
                      animation: 'slideInUp 0.6s ease-in-out 0.6s both'
                    }}>
                      You can now apply promocodes!
                    </Typography>
                  </Box>
                </Box>
              )}

              {bestApplicablePromo ? (
                <>
                  <Typography sx={{
                    fontSize: 'inherit',
                    fontWeight: 700,
                    color: '#ffd700',
                    mb: 0.5,
                    animation: showCelebration ? 'pulse 2s infinite' : 'none'
                  }}>
                    🎉 PROMOCODE APPLICABLE! 🎉
                  </Typography>
                  <Typography sx={{ fontSize: 'inherit', mb: 0.5 }}>
                    {bestApplicablePromo.discountType === 'percentage'
                      ? `Get ${bestApplicablePromo.discountValue}% OFF - Save up to ₹${potentialDiscount.toFixed(2)}`
                      : `Get Flat ₹${bestApplicablePromo.discountValue} OFF - Save ₹${potentialDiscount.toFixed(2)}`
                    }
                  </Typography>
                  <Typography sx={{ fontSize: 12, opacity: 0.9, fontStyle: 'italic' }}>
                    Apply promocode at checkout to get your discount!
                  </Typography>
                </>
              ) : bestOffer ? (
                <>
                  <Typography sx={{
                    mb: 0.5,
                    fontSize: 'inherit',
                    fontWeight: 600,
                    color: '#ffd700'
                  }}>
                    💡 UNLOCK PROMOCODES!
                  </Typography>
                  <Typography sx={{ mb: 0.5, fontSize: 'inherit' }}>
                    Add items worth ₹{amountNeededToUnlock.toFixed(2)} more to unlock
                  </Typography>
                  <Typography sx={{ fontSize: 12, opacity: 0.9 }}>
                    {bestOffer.discountType === 'percentage'
                      ? `Get up to ${bestOffer.discountValue}% OFF`
                      : `Get up to ₹${bestOffer.discountValue} OFF`
                    }
                  </Typography>
                </>
              ) : (
                <Typography sx={{ fontSize: 'inherit' }}>
                  No promocodes available
                </Typography>
              )}
            </Box>

          </Box>
        )
      }

      {/* Address Selection Dialog */}
      <Dialog
        open={locationDialogOpen}
        onClose={handleLocationClose}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 3,
            maxHeight: '80vh'
          }
        }}
      >
        <DialogTitle sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          pb: 1
        }}>
          <RoomIcon sx={{ color: 'primary.main' }} />
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            Select Delivery Address
          </Typography>
        </DialogTitle>

        <DialogContent sx={{ p: 0 }}>
          {addressesLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <Typography>Loading addresses...</Typography>
            </Box>
          ) : userAddresses.length === 0 ? (
            <Box sx={{ p: 3, textAlign: 'center' }}>
              <Typography variant="body1" color="text.secondary" sx={{ mb: 2 }}>
                No saved addresses found
              </Typography>
              <Button
                variant="contained"
                onClick={() => {
                  handleLocationClose();
                  navigate('/profile');
                }}
                sx={{ borderRadius: 2 }}
              >
                Add New Address
              </Button>
            </Box>
          ) : (
            <Box sx={{ p: 2 }}>
              {userAddresses.map((address) => (
                <Card
                  key={address._id}
                  sx={{
                    mb: 2,
                    cursor: 'pointer',
                    border: selectedAddress?._id === address._id ? '2px solid #1976d2' : '1px solid #e0e0e0',
                    transition: 'all 0.2s',
                    '&:hover': {
                      border: '2px solid #1976d2',
                      boxShadow: '0 4px 12px rgba(25,118,210,0.15)'
                    }
                  }}
                  onClick={() => handleAddressSelect(address)}
                >
                  <CardContent sx={{ p: 2 }}>
                    <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                      <Box sx={{ flex: 1 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                          <Typography variant="h6" sx={{ fontWeight: 600, color: 'primary.main' }}>
                            {address.addressName}
                          </Typography>
                          {address.isDefault && (
                            <Box sx={{
                              bgcolor: '#ffd700',
                              color: '#333',
                              px: 1,
                              py: 0.25,
                              borderRadius: 1,
                              fontSize: 12,
                              fontWeight: 600
                            }}>
                              DEFAULT
                            </Box>
                          )}
                        </Box>
                        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                          {address.fullAddress}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {address.street}, {address.city}, {address.state} - {address.zipCode}
                        </Typography>
                      </Box>
                      {selectedAddress?._id === address._id && (
                        <Box sx={{
                          width: 20,
                          height: 20,
                          borderRadius: '50%',
                          bgcolor: '#1976d2',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: '#fff',
                          fontSize: 12
                        }}>
                          ✓
                        </Box>
                      )}
                    </Box>
                  </CardContent>
                </Card>
              ))}
            </Box>
          )}
        </DialogContent>

        <DialogActions sx={{ p: 2, pt: 0 }}>
          <Button
            onClick={() => {
              handleLocationClose();
              navigate('/profile');
            }}
            sx={{ borderRadius: 2 }}
          >
            Manage Addresses
          </Button>
          <Button
            onClick={handleLocationClose}
            variant="contained"
            sx={{ borderRadius: 2 }}
          >
            Close
          </Button>
        </DialogActions>
      </Dialog>

      {/* Image Preview Dialog */}
      <Dialog
        open={imageDialogOpen}
        onClose={() => setImageDialogOpen(false)}
        maxWidth="md"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 3,
            maxHeight: '90vh',
            overflow: 'hidden'
          }
        }}
      >
        <DialogTitle sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          pb: 1
        }}>
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            {dialogImageAlt}
          </Typography>
          <IconButton
            onClick={() => setImageDialogOpen(false)}
            sx={{
              color: 'text.secondary',
              '&:hover': {
                bgcolor: 'rgba(0,0,0,0.1)'
              }
            }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>

        <DialogContent sx={{ p: 0, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          <Box sx={{
            width: '100%',
            height: '100%',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            p: 2
          }}>
            <img
              src={dialogImageSrc}
              alt={dialogImageAlt}
              style={{
                maxWidth: '100%',
                maxHeight: '70vh',
                objectFit: 'contain',
                borderRadius: 8,
                boxShadow: '0 8px 32px rgba(0,0,0,0.2)'
              }}
              onError={(e) => {
                e.target.style.display = 'none';
                e.target.nextSibling.style.display = 'flex';
              }}
            />
            <Box sx={{
              display: 'none',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              height: '200px',
              color: 'text.secondary'
            }}>
              <Typography variant="h6" sx={{ mb: 1 }}>
                Image not available
              </Typography>
              <Typography variant="body2">
                Unable to load the image
              </Typography>
            </Box>
          </Box>
        </DialogContent>
      </Dialog>

      {/* Dish Selection Dialog */}
      <DishSelectionDialog
        key={selectedDish?._id || 'default'}
        open={dishSelectionOpen}
        onClose={handleDishSelectionClose}
        dish={selectedDish}
        onAddToCart={handleDishSelectionAddToCart}
      />

      {/* Compact Order   up */}
      <CompactOrderPopup />
      {/* Error Snackbar */}
      <Snackbar
        open={errorSnackbarOpen}
        autoHideDuration={3000}
        onClose={() => setErrorSnackbarOpen(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert onClose={() => setErrorSnackbarOpen(false)} severity="error" sx={{ width: '100%' }}>
          {outletStatusMessage || 'Restaurant is currently closed'}
        </Alert>
      </Snackbar>
    </Box >
  );
};

export default Home;
