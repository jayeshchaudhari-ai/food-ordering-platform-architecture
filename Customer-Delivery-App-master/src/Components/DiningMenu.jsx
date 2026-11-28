import React, { useEffect, useState, useMemo } from 'react';
import { 
  Box, 
  Typography, 
  Container, 
  CircularProgress, 
  Tabs,
  Tab,
  Fade,
  IconButton,
  Grid,
  TextField,
  InputAdornment
} from '@mui/material';
import ArrowBackIosNewIcon from '@mui/icons-material/ArrowBackIosNew';
import SearchIcon from '@mui/icons-material/Search';
import { useNavigate } from 'react-router-dom';
import api from '../utils/axiosConfig';
import OptimizedImage from './OptimizedImage';
import { getImageUrl } from '../utils/imageUtils';
import slider1 from '../assets/slider1.jpg'; // Header background

const DiningMenu = () => {
  const navigate = useNavigate();
  const [dishes, setDishes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState(0);
  const [filterType, setFilterType] = useState('all'); // all, veg, nonveg, egg
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const fetchDishes = async () => {
      try {
        const response = await api.get('/dishes');
        if (response.data && Array.isArray(response.data)) {
          setDishes(response.data.filter(dish => dish.available !== false));
        }
      } catch (error) {
        console.error('Error fetching menu:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchDishes();
  }, []);

  // Extract and order categories
  const categories = useMemo(() => {
    const uniqueCats = new Set();
    const orderedCats = [];
    dishes.forEach(dish => {
      if (dish.DishCategory && !uniqueCats.has(dish.DishCategory)) {
        uniqueCats.add(dish.DishCategory);
        orderedCats.push(dish.DishCategory);
      }
    });
    return orderedCats;
  }, [dishes]);

  const handleCategoryChange = (event, newValue) => {
    setActiveCategory(newValue);
    const categoryId = categories[newValue];
    const element = document.getElementById(`category-${categoryId}`);
    if (element) {
      const y = element.getBoundingClientRect().top + window.scrollY - 180;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  };

  // Group and filter dishes
  const groupedDishes = useMemo(() => {
    return categories.reduce((acc, category) => {
      const categoryDishes = dishes.filter(dish => {
        if (dish.DishCategory !== category) return false;
        if (filterType !== 'all' && dish.DishType?.toLowerCase() !== filterType) return false;
        if (searchQuery) {
          const searchLower = searchQuery.toLowerCase();
          return (
            dish.DishName?.toLowerCase().includes(searchLower) ||
            dish.DishDescription?.toLowerCase().includes(searchLower)
          );
        }
        return true;
      });
      if (categoryDishes.length > 0) {
        acc[category] = categoryDishes;
      }
      return acc;
    }, {});
  }, [categories, dishes, filterType, searchQuery]);

  const activeCategories = Object.keys(groupedDishes);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', bgcolor: '#FAFAFA' }}>
        <CircularProgress sx={{ color: '#c5a059' }} />
      </Box>
    );
  }

  return (
    <Box sx={{ bgcolor: '#FAFAFA', minHeight: '100vh', color: '#1A1A1A', pb: 12, fontFamily: '"Inter", "Helvetica Neue", sans-serif' }}>
      
      {/* Header section with an elegant, modern curve */}
      <Box sx={{
        position: 'relative',
        height: '35vh',
        width: '100%',
        overflow: 'hidden',
        borderBottomLeftRadius: 32,
        borderBottomRightRadius: 32,
        boxShadow: '0 10px 40px rgba(0,0,0,0.08)'
      }}>
        {/* Background Image */}
        <Box sx={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundImage: `url(${slider1})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          filter: 'brightness(0.7) saturate(1.2)',
        }} />
        
        {/* Gradient Overlay */}
        <Box sx={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'linear-gradient(to bottom, rgba(0,0,0,0.2) 0%, rgba(0,0,0,0.6) 100%)',
        }} />

        {/* Top Bar
        <Box sx={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          p: 3,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          zIndex: 2
        }}>
          <IconButton 
            onClick={() => navigate('/')} 
            sx={{ 
              color: '#111', 
              bgcolor: 'rgba(255,255,255,0.85)',
              backdropFilter: 'blur(10px)',
              '&:hover': { bgcolor: '#fff' }
            }}
          >
            <ArrowBackIosNewIcon fontSize="small" />
          </IconButton>
        </Box> */}

        {/* Title */}
        <Box sx={{
          position: 'absolute',
          bottom: 40,
          left: 0,
          right: 0,
          textAlign: 'center',
          zIndex: 2,
          px: 3
        }}>
          <Typography variant="h3" sx={{ 
            fontFamily: '"Playfair Display", serif', 
            fontWeight: 600, 
            color: '#fff',
            letterSpacing: '1px',
            textShadow: '0 4px 15px rgba(0,0,0,0.4)'
          }}>
            Our Menu
          </Typography>
          <Typography variant="subtitle2" sx={{ 
            color: 'rgba(255,255,255,0.9)', 
            mt: 1, 
            fontWeight: 400, 
            letterSpacing: '2px', 
            textTransform: 'uppercase' 
          }}>
            Regal Spices Dining
          </Typography>
        </Box>
      </Box>

      <Container maxWidth="lg" sx={{ mt: 0, position: 'relative', zIndex: 10, px: { xs: 2, sm: 4, md: 6 } }}>
        
        {/* Global Keyframes for Animations */}
        <style>
          {`
            @keyframes spinGoldenBorder {
              0% { transform: translate(-50%, -50%) rotate(0deg); }
              100% { transform: translate(-50%, -50%) rotate(360deg); }
            }
          `}
        </style>

        {/* Search Bar */}
        <Box sx={{ pt: 4, pb: 1, maxWidth: 600, mx: 'auto' }}>
          <Box sx={{
            position: 'relative',
            borderRadius: 30,
            overflow: 'hidden',
            p: '2px', // Border width
            boxShadow: '0 0 20px rgba(197, 160, 89, 0.25)', // Subtle golden glow
            '&::before': {
              content: '""',
              position: 'absolute',
              top: '50%',
              left: '50%',
              width: '200%',
              height: '300%',
              background: 'conic-gradient(from 0deg, transparent 0%, transparent 70%, #c5a059 100%)',
              animation: 'spinGoldenBorder 7s linear infinite',
              zIndex: 0
            }
          }}>
            <TextField
              fullWidth
              placeholder="Search for dishes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon sx={{ color: '#c5a059' }} />
                  </InputAdornment>
                ),
                sx: {
                  borderRadius: 30,
                  bgcolor: '#fff',
                  position: 'relative',
                  zIndex: 1, // Keep above the spinning gradient
                  '& fieldset': { border: 'none' }, // Remove default border
                  transition: 'all 0.3s ease',
                  fontFamily: '"Inter", sans-serif',
                }
              }}
            />
          </Box>
        </Box>

        {/* Easy Browse Filters (Premium Pills) */}
        <Box sx={{ 
          display: 'flex', 
          justifyContent: 'center', 
          gap: 2,
          py: 2,
          flexWrap: 'wrap'
        }}>
          {['all', 'veg', 'nonveg'].map((type) => (
            <Box 
              key={type}
              onClick={() => setFilterType(type)}
              sx={{ 
                cursor: 'pointer',
                px: 4,
                py: 1.2,
                borderRadius: 30,
                border: '1px solid',
                borderColor: filterType === type ? '#c5a059' : 'rgba(0,0,0,0.08)',
                bgcolor: filterType === type ? '#c5a059' : '#fff',
                color: filterType === type ? '#fff' : '#555',
                boxShadow: filterType === type ? '0 4px 15px rgba(197, 160, 89, 0.3)' : '0 2px 10px rgba(0,0,0,0.02)',
                transition: 'all 0.3s ease',
                '&:hover': {
                  transform: 'translateY(-2px)',
                  boxShadow: filterType === type ? '0 6px 20px rgba(197, 160, 89, 0.4)' : '0 4px 15px rgba(0,0,0,0.05)',
                }
              }}
            >
              <Typography sx={{ 
                fontSize: '0.85rem',
                letterSpacing: '1px',
                textTransform: 'uppercase',
                fontWeight: 600,
              }}>
                {type === 'nonveg' ? 'Non-Veg' : type}
              </Typography>
            </Box>
          ))}
        </Box>

        {/* Sticky Category Navigation (Modern Glassmorphism) */}
        {activeCategories.length > 0 && (
          <Box sx={{ 
            position: 'sticky', 
            top: 0, 
            zIndex: 100,
            bgcolor: 'rgba(250, 250, 250, 0.9)',
            backdropFilter: 'blur(16px)',
            py: 1.5,
            mx: -2,
            px: 2,
            borderBottom: '1px solid rgba(0,0,0,0.05)',
            mb: 5
          }}>
            <Tabs 
              value={activeCategory} 
              onChange={handleCategoryChange}
              variant="scrollable"
              scrollButtons="auto"
              sx={{
                minHeight: 40,
                '& .MuiTabs-indicator': { 
                  backgroundColor: '#c5a059',
                  height: 3,
                  borderRadius: '3px 3px 0 0'
                },
                '& .MuiTab-root': { 
                  color: '#888', 
                  fontWeight: 500, 
                  fontSize: '0.9rem', 
                  minWidth: 'auto', 
                  px: 2.5,
                  py: 1,
                  minHeight: 40,
                  textTransform: 'capitalize',
                  transition: 'all 0.3s ease'
                },
                '& .Mui-selected': { 
                  color: '#1A1A1A !important', 
                  fontWeight: 700 
                },
              }}
            >
              {categories.map((cat, index) => (
                <Tab key={cat} label={cat} value={index} sx={{ display: activeCategories.includes(cat) ? 'inline-flex' : 'none' }} />
              ))}
            </Tabs>
          </Box>
        )}

        {/* Menu Items */}
        <Box sx={{ mt: 2 }}>
          {activeCategories.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 8 }}>
              <Typography variant="body1" sx={{ color: '#888', fontStyle: 'italic' }}>
                No dishes found for this selection.
              </Typography>
            </Box>
          ) : (
            categories.map((category) => {
              const catDishes = groupedDishes[category];
              if (!catDishes || catDishes.length === 0) return null;

              return (
                <Box key={category} id={`category-${category}`} sx={{ mb: 8, scrollMarginTop: '160px' }}>
                  {/* Category Header */}
                  <Typography variant="h4" sx={{ 
                    color: '#1A1A1A', 
                    fontFamily: '"Playfair Display", serif',
                    fontWeight: 700,
                    mb: 4,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 2,
                    '&::after': {
                      content: '""',
                      flex: 1,
                      height: '1px',
                      bgcolor: 'rgba(0,0,0,0.08)'
                    }
                  }}>
                    {category}
                  </Typography>

                  {/* Responsive Grid for Easy Browsing */}
                  <Grid container spacing={3}>
                    {catDishes.map((dish) => (
                      <Grid item xs={12} md={6} key={dish._id}>
                        <Fade in={true}>
                          <Box sx={{ 
                            display: 'flex',
                            bgcolor: '#fff',
                            borderRadius: 4,
                            p: 2,
                            height: '100%',
                            boxShadow: '0 4px 20px rgba(0,0,0,0.03)',
                            border: '1px solid rgba(0,0,0,0.02)',
                            transition: 'transform 0.3s ease, box-shadow 0.3s ease',
                            cursor: 'pointer',
                            '&:hover': {
                              transform: 'translateY(-4px)',
                              boxShadow: '0 12px 30px rgba(0,0,0,0.08)'
                            }
                          }}>
                            {/* Modern Square Image with soft radius */}
                            {dish.DishImage && (
                              <Box sx={{ 
                                width: { xs: 100, sm: 130 }, 
                                height: { xs: 100, sm: 130 }, 
                                minWidth: { xs: 100, sm: 130 },
                                borderRadius: 3, 
                                overflow: 'hidden',
                                mr: 2.5,
                                bgcolor: '#f5f5f5',
                                alignSelf: 'flex-start'
                              }}>
                                <OptimizedImage
                                  src={getImageUrl(dish.DishImage)}
                                  alt={dish.DishName}
                                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                />
                              </Box>
                            )}

                            {/* Content */}
                            <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                                <Box>
                                  <Typography variant="h6" sx={{ 
                                    color: '#1A1A1A', 
                                    fontWeight: 700, 
                                    fontSize: '1.1rem',
                                    lineHeight: 1.3,
                                    mb: 0.5
                                  }}>
                                    {dish.DishName}
                                  </Typography>
                                  
                                  {/* Veg/Non-Veg subtle indicator */}
                                  {dish.DishType && (
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 1 }}>
                                      <Box sx={{ 
                                        width: 14, height: 14, 
                                        border: `1px solid ${dish.DishType.toLowerCase() === 'veg' ? '#4caf50' : dish.DishType.toLowerCase() === 'egg' ? '#fbc02d' : '#e53935'}`,
                                        display: 'flex', justifyContent: 'center', alignItems: 'center',
                                        borderRadius: '3px'
                                      }}>
                                        <Box sx={{ 
                                          width: 8, height: 8, borderRadius: '50%',
                                          bgcolor: dish.DishType.toLowerCase() === 'veg' ? '#4caf50' : dish.DishType.toLowerCase() === 'egg' ? '#fbc02d' : '#e53935'
                                        }} />
                                      </Box>
                                      <Typography sx={{ fontSize: '0.75rem', color: '#666', fontWeight: 500 }}>
                                        {dish.DishType.toLowerCase() === 'veg' ? 'Vegetarian' : dish.DishType.toLowerCase() === 'egg' ? 'Contains Egg' : 'Non-Vegetarian'}
                                      </Typography>
                                    </Box>
                                  )}
                                </Box>
                                
                                {dish.hasVariants && dish.variants && dish.variants.length > 0 ? (
                                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, pl: 1, justifyContent: 'flex-end' }}>
                                    {dish.variants.map((v, i) => (
                                      <Box key={i} sx={{ 
                                        border: '1px solid rgba(197, 160, 89, 0.3)',
                                        borderRadius: 2,
                                        px: 1, py: 0.25,
                                        bgcolor: 'rgba(197, 160, 89, 0.05)',
                                        display: 'flex', alignItems: 'center', gap: 0.5
                                      }}>
                                        <Typography sx={{ fontSize: '0.75rem', color: '#666', fontWeight: 600 }}>{v.name}</Typography>
                                        <Typography sx={{ fontSize: '0.85rem', color: '#c48818', fontWeight: 700 }}>₹{v.diningPrice || v.price}</Typography>
                                      </Box>
                                    ))}
                                  </Box>
                                ) : (
                                  <Typography sx={{ 
                                    color: '#c48818', 
                                    fontWeight: 700, 
                                    fontSize: '1.30rem',
                                    pl: 1
                                  }}>
                                    ₹{dish.DiningPrice || dish.DishPrice}
                                  </Typography>
                                )}
                              </Box>
                              
                              {dish.DishDescription && (
                                <Typography variant="body2" sx={{ 
                                  color: '#777', 
                                  lineHeight: 1.5, 
                                  fontSize: '0.85rem',
                                  display: '-webkit-box',
                                  WebkitLineClamp: 2,
                                  WebkitBoxOrient: 'vertical',
                                  overflow: 'hidden',
                                  mb: 1.5
                                }}>
                                  {dish.DishDescription}
                                </Typography>
                              )}

                              <Box sx={{ mt: 'auto', display: 'flex', gap: 1 }}>
                                {dish.isBestseller && (
                                  <Box sx={{ bgcolor: 'rgba(197, 160, 89, 0.1)', px: 1.5, py: 0.5, borderRadius: 1 }}>
                                    <Typography sx={{ fontSize: '0.7rem', color: '#c5a059', fontWeight: 700, textTransform: 'uppercase' }}>
                                      Chef's Special
                                    </Typography>
                                  </Box>
                                )}
                              </Box>
                            </Box>

                          </Box>
                        </Fade>
                      </Grid>
                    ))}
                  </Grid>
                </Box>
              );
            })
          )}
        </Box>

        {/* Menu Disclaimers */}
        <Box sx={{ mt: 8, pt: 4, borderTop: '1px solid rgba(0,0,0,0.05)', textAlign: 'center' }}>
          <Typography variant="body2" sx={{ color: '#777', fontStyle: 'italic', mb: 1 }}>
            * Prices are exclusive of Packaging charges and GST.
          </Typography>
          <Typography variant="body2" sx={{ color: '#c5a059', fontWeight: 600 }}>
            * 10% extra charge applies on Room Service.
          </Typography>
        </Box>
      </Container>
    </Box>
  );
};

export default DiningMenu;
