import React, { useState } from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Typography,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Alert,
  CircularProgress,
  Chip,
  IconButton,
  Tooltip,
  Stepper,
  Step,
  StepLabel,
  StepContent,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Grid,
  Accordion,
  AccordionSummary,
  AccordionDetails
} from '@mui/material';
import {
  CloudUpload as UploadIcon,
  Download as DownloadIcon,
  CheckCircle as CheckIcon,
  Error as ErrorIcon,
  Close as CloseIcon,
  Preview as PreviewIcon,
  ExpandMore as ExpandMoreIcon
} from '@mui/icons-material';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import api from '../utils/axiosConfig';

const ExcelImport = ({ open, onClose, onImportSuccess }) => {
  const [activeStep, setActiveStep] = useState(0);
  const [excelData, setExcelData] = useState([]);
  const [validationErrors, setValidationErrors] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [importProgress, setImportProgress] = useState(0);
  const [importResults, setImportResults] = useState({ success: 0, failed: 0, errors: [] });

  const dishTypes = ['veg', 'nonveg', 'egg'];
  const defaultCategories = ['Starter', 'Main Course', 'Dessert', 'Beverage', 'Snacks', 'Salad', 'Soup'];

  // Helper function to parse variants and addons from string format
  const parseVariantsAndAddons = (variantsStr, addonsStr) => {
    const variants = [];
    const addons = [];

    // Parse variants (format: "Small:50,Medium:100,Large:150")
    if (variantsStr && variantsStr.trim()) {
      const variantPairs = variantsStr.split(',').map(pair => pair.trim());
      variantPairs.forEach(pair => {
        const [name, price] = pair.split(':').map(item => item.trim());
        if (name && price && !isNaN(parseFloat(price))) {
          variants.push({
            name: name,
            price: parseFloat(price),
            available: true
          });
        }
      });
    }

    // Parse addons (format: "Extra Cheese:30,Extra Spice:20")
    if (addonsStr && addonsStr.trim()) {
      const addonPairs = addonsStr.split(',').map(pair => pair.trim());
      addonPairs.forEach(pair => {
        const [name, price] = pair.split(':').map(item => item.trim());
        if (name && price && !isNaN(parseFloat(price))) {
          addons.push({
            name: name,
            price: parseFloat(price),
            available: true
          });
        }
      });
    }

    return { variants, addons };
  };

  const handleFileUpload = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const workbook = XLSX.read(e.target.result, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const data = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

        // Remove empty rows and convert to objects
        const processedData = data
          .filter(row => row.some(cell => cell !== null && cell !== undefined && cell !== ''))
          .slice(1) // Remove header row
          .map((row, index) => {
            const { variants, addons } = parseVariantsAndAddons(row[6] || '', row[7] || '');
            return {
              id: index + 1,
              DishName: row[0] || '',
              DishType: row[1] || '',
              DishCategory: row[2] || '',
              DishPrice: row[3] || 0,
              available: row[4] !== undefined ? row[4] : true,
              imageUrl: row[5] || '',
              variants: variants,
              addons: addons,
              hasVariants: variants.length > 0,
              hasAddons: addons.length > 0,
              errors: []
            };
          });

        setExcelData(processedData);
        validateData(processedData);
        setActiveStep(1);
      } catch (error) {
        console.error('Error reading Excel file:', error);
        alert('Error reading Excel file. Please check the file format.');
      }
    };
    reader.readAsBinaryString(file);
  };

  const validateData = (data) => {
    const errors = [];
    
    data.forEach((row, index) => {
      const rowErrors = [];
      
      // Validate DishName
      if (!row.DishName || row.DishName.trim() === '') {
        rowErrors.push('Dish Name is required');
      }
      
      // Validate DishType
      if (!row.DishType || !dishTypes.includes(row.DishType.toLowerCase())) {
        rowErrors.push(`Dish Type must be one of: ${dishTypes.join(', ')}`);
      }
      
      // Validate DishCategory
      if (!row.DishCategory || row.DishCategory.trim() === '') {
        rowErrors.push('Dish Category is required');
      }
      
      // Validate DishPrice
      const price = parseFloat(row.DishPrice);
      if (isNaN(price) || price < 0) {
        rowErrors.push('Dish Price must be a valid positive number');
      }
      
      // Validate variants
      if (row.variants && row.variants.length > 0) {
        row.variants.forEach((variant, vIndex) => {
          if (!variant.name || variant.name.trim() === '') {
            rowErrors.push(`Variant ${vIndex + 1}: Name is required`);
          }
          if (isNaN(variant.price) || variant.price < 0) {
            rowErrors.push(`Variant ${vIndex + 1}: Price must be a valid positive number`);
          }
        });
      }
      
      // Validate addons
      if (row.addons && row.addons.length > 0) {
        row.addons.forEach((addon, aIndex) => {
          if (!addon.name || addon.name.trim() === '') {
            rowErrors.push(`Addon ${aIndex + 1}: Name is required`);
          }
          if (isNaN(addon.price) || addon.price < 0) {
            rowErrors.push(`Addon ${aIndex + 1}: Price must be a valid positive number`);
          }
        });
      }
      
      if (rowErrors.length > 0) {
        errors.push({ row: index + 1, errors: rowErrors });
      }
    });
    
    setValidationErrors(errors);
  };

  const downloadTemplate = () => {
    const template = [
      ['DishName', 'DishType', 'DishCategory', 'DishPrice', 'Available', 'ImageUrl', 'Variants', 'Addons'],
      ['Butter Chicken', 'nonveg', 'Main Course', '250', 'true', 'https://example.com/image.jpg', 'Small:200,Medium:250,Large:300', 'Extra Spice:20,Extra Cream:30'],
      ['Paneer Tikka', 'veg', 'Starter', '180', 'true', '', 'Regular:180,Family Pack:350', 'Extra Cheese:25'],
      ['Chicken Biryani', 'nonveg', 'Main Course', '300', 'true', '', 'Half:150,Full:300', 'Extra Raita:15,Extra Pickle:10'],
      ['Gulab Jamun', 'veg', 'Dessert', '80', 'true', '', '', 'Extra Sugar:5'],
      ['Masala Dosa', 'veg', 'Main Course', '120', 'true', '', 'Regular:120,Paper Dosa:150', 'Extra Chutney:10,Extra Sambar:15']
    ];

    const ws = XLSX.utils.aoa_to_sheet(template);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Dishes Template');
    
    const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const data = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    saveAs(data, 'dishes_import_template_with_variants_addons.xlsx');
  };

  const handleBulkImport = async () => {
    setIsLoading(true);
    setImportProgress(0);
    setImportResults({ success: 0, failed: 0, errors: [] });

    const validData = excelData.filter((_, index) => 
      !validationErrors.some(error => error.row === index + 1)
    );

    try {
      // Use bulk import endpoint for better performance
      const response = await api.post('/bulkimport', {
        dishes: validData.map(dish => ({
          DishName: dish.DishName,
          DishType: dish.DishType.toLowerCase(),
          DishCategory: dish.DishCategory,
          DishPrice: parseFloat(dish.DishPrice),
          available: dish.available,
          variants: dish.variants || [],
          addons: dish.addons || [],
          hasVariants: dish.hasVariants || false,
          hasAddons: dish.hasAddons || false
        }))
      });

      setImportResults(response.data);
      setImportProgress(100);
    } catch (error) {
      console.error('Bulk import error:', error);
      setImportResults({
        success: 0,
        failed: validData.length,
        errors: [{
          row: 1,
          dish: 'Bulk Import',
          error: error.response?.data?.message || 'Bulk import failed'
        }]
      });
    }

    setIsLoading(false);
    setActiveStep(2);

    if (importResults.success > 0) {
      onImportSuccess?.();
    }
  };

  const resetImport = () => {
    setExcelData([]);
    setValidationErrors([]);
    setImportProgress(0);
    setImportResults({ success: 0, failed: 0, errors: [] });
    setActiveStep(0);
  };

  const handleClose = () => {
    resetImport();
    onClose();
  };

  return (
    <Dialog 
      open={open} 
      onClose={handleClose}
      maxWidth="lg"
      fullWidth
      PaperProps={{
        sx: { minHeight: '80vh' }
      }}
    >
      <DialogTitle sx={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center',
        borderBottom: '1px solid #e0e0e0'
      }}>
        <Typography variant="h5" sx={{ fontWeight: 700 }}>
          Bulk Import Dishes
        </Typography>
        <IconButton onClick={handleClose}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ p: 3 }}>
        <Stepper activeStep={activeStep} orientation="vertical">
          {/* Step 1: Upload File */}
          <Step>
            <StepLabel>
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                Step 1: Upload Excel File
              </Typography>
            </StepLabel>
            <StepContent>
              <Box sx={{ mt: 2 }}>
                <Paper sx={{ p: 3, textAlign: 'center', border: '2px dashed #ccc' }}>
                  <UploadIcon sx={{ fontSize: 48, color: 'primary.main', mb: 2 }} />
                  <Typography variant="h6" sx={{ mb: 2 }}>
                    Upload Excel File
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                    Please upload an Excel file (.xlsx) with the correct format
                  </Typography>
                  
                  <Accordion sx={{ mb: 3, maxWidth: 600, mx: 'auto' }}>
                    <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                        Format Instructions
                      </Typography>
                    </AccordionSummary>
                    <AccordionDetails>
                      <Typography variant="body2" sx={{ mb: 2 }}>
                        <strong>Columns:</strong> DishName, DishType, DishCategory, DishPrice, Available, ImageUrl, Variants, Addons
                      </Typography>
                      <Typography variant="body2" sx={{ mb: 2 }}>
                        <strong>DishType:</strong> veg, nonveg, or egg
                      </Typography>
                      <Typography variant="body2" sx={{ mb: 2 }}>
                        <strong>Variants Format:</strong> "Small:200,Medium:250,Large:300" (name:price pairs separated by commas)
                      </Typography>
                      <Typography variant="body2" sx={{ mb: 2 }}>
                        <strong>Addons Format:</strong> "Extra Cheese:25,Extra Spice:20" (name:price pairs separated by commas)
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Leave Variants or Addons empty if not needed
                      </Typography>
                    </AccordionDetails>
                  </Accordion>
                  
                  <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', flexWrap: 'wrap' }}>
                    <Button
                      variant="contained"
                      component="label"
                      startIcon={<UploadIcon />}
                      sx={{ mb: 2 }}
                    >
                      Choose File
                      <input
                        type="file"
                        hidden
                        accept=".xlsx,.xls"
                        onChange={handleFileUpload}
                      />
                    </Button>
                    
                    <Button
                      variant="outlined"
                      startIcon={<DownloadIcon />}
                      onClick={downloadTemplate}
                      sx={{ mb: 2 }}
                    >
                      Download Template
                    </Button>
                  </Box>

                  <Typography variant="caption" color="text.secondary">
                    Supported formats: .xlsx, .xls
                  </Typography>
                </Paper>

                {excelData.length > 0 && (
                  <Alert severity="success" sx={{ mt: 2 }}>
                    File uploaded successfully! {excelData.length} dishes found.
                  </Alert>
                )}
              </Box>
            </StepContent>
          </Step>

          {/* Step 2: Preview & Validate */}
          <Step>
            <StepLabel>
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                Step 2: Preview & Validate
              </Typography>
            </StepLabel>
            <StepContent>
              <Box sx={{ mt: 2 }}>
                {validationErrors.length > 0 && (
                  <Alert severity="warning" sx={{ mb: 2 }}>
                    Found {validationErrors.length} rows with validation errors. Please fix them before importing.
                  </Alert>
                )}

                <TableContainer component={Paper} sx={{ maxHeight: 400 }}>
                  <Table stickyHeader>
                    <TableHead>
                      <TableRow>
                        <TableCell>Row</TableCell>
                        <TableCell>Dish Name</TableCell>
                        <TableCell>Type</TableCell>
                        <TableCell>Category</TableCell>
                        <TableCell>Price</TableCell>
                        <TableCell>Available</TableCell>
                        <TableCell>Variants</TableCell>
                        <TableCell>Addons</TableCell>
                        <TableCell>Status</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {excelData.map((row, index) => {
                        const hasError = validationErrors.some(error => error.row === index + 1);
                        const rowErrors = validationErrors.find(error => error.row === index + 1);
                        
                        return (
                          <TableRow key={index} sx={{ 
                            bgcolor: hasError ? 'rgba(255, 0, 0, 0.05)' : 'inherit' 
                          }}>
                            <TableCell>{index + 1}</TableCell>
                            <TableCell>{row.DishName}</TableCell>
                            <TableCell>
                              <Chip 
                                label={row.DishType} 
                                size="small"
                                color={dishTypes.includes(row.DishType.toLowerCase()) ? 'success' : 'error'}
                              />
                            </TableCell>
                            <TableCell>{row.DishCategory}</TableCell>
                            <TableCell>₹{row.DishPrice}</TableCell>
                            <TableCell>
                              <Chip 
                                label={row.available ? 'Yes' : 'No'} 
                                size="small"
                                color={row.available ? 'success' : 'default'}
                              />
                            </TableCell>
                            <TableCell>
                              {row.variants && row.variants.length > 0 ? (
                                <Box>
                                  {row.variants.map((variant, vIndex) => (
                                    <Chip
                                      key={vIndex}
                                      label={`${variant.name}: ₹${variant.price}`}
                                      size="small"
                                      variant="outlined"
                                      sx={{ mb: 0.5, mr: 0.5 }}
                                    />
                                  ))}
                                </Box>
                              ) : (
                                <Typography variant="caption" color="text.secondary">
                                  None
                                </Typography>
                              )}
                            </TableCell>
                            <TableCell>
                              {row.addons && row.addons.length > 0 ? (
                                <Box>
                                  {row.addons.map((addon, aIndex) => (
                                    <Chip
                                      key={aIndex}
                                      label={`${addon.name}: ₹${addon.price}`}
                                      size="small"
                                      variant="outlined"
                                      sx={{ mb: 0.5, mr: 0.5 }}
                                    />
                                  ))}
                                </Box>
                              ) : (
                                <Typography variant="caption" color="text.secondary">
                                  None
                                </Typography>
                              )}
                            </TableCell>
                            <TableCell>
                              {hasError ? (
                                <Tooltip title={rowErrors?.errors.join(', ')}>
                                  <ErrorIcon color="error" />
                                </Tooltip>
                              ) : (
                                <CheckIcon color="success" />
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </TableContainer>

                <Box sx={{ mt: 2, display: 'flex', gap: 2 }}>
                  <Button
                    variant="contained"
                    onClick={handleBulkImport}
                    disabled={validationErrors.length > 0 || isLoading}
                    startIcon={<UploadIcon />}
                  >
                    Import Dishes
                  </Button>
                  <Button
                    variant="outlined"
                    onClick={() => setActiveStep(0)}
                  >
                    Back
                  </Button>
                </Box>
              </Box>
            </StepContent>
          </Step>

          {/* Step 3: Import Results */}
          <Step>
            <StepLabel>
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                Step 3: Import Results
              </Typography>
            </StepLabel>
            <StepContent>
              <Box sx={{ mt: 2 }}>
                {isLoading ? (
                  <Box sx={{ textAlign: 'center', py: 4 }}>
                    <CircularProgress sx={{ mb: 2 }} />
                    <Typography>Importing dishes... {Math.round(importProgress)}%</Typography>
                  </Box>
                ) : (
                  <Box>
                    <Alert 
                      severity={importResults.success > 0 ? 'success' : 'error'}
                      sx={{ mb: 2 }}
                    >
                      Import completed! {importResults.success} dishes imported successfully, {importResults.failed} failed.
                    </Alert>

                    {importResults.errors.length > 0 && (
                      <Paper sx={{ p: 2, mb: 2 }}>
                        <Typography variant="h6" sx={{ mb: 2 }}>
                          Import Errors:
                        </Typography>
                        {importResults.errors.map((error, index) => (
                          <Typography key={index} variant="body2" color="error" sx={{ mb: 1 }}>
                            Row {error.row} ({error.dish}): {error.error}
                          </Typography>
                        ))}
                      </Paper>
                    )}

                    <Box sx={{ display: 'flex', gap: 2 }}>
                      <Button
                        variant="contained"
                        onClick={handleClose}
                      >
                        Done
                      </Button>
                      <Button
                        variant="outlined"
                        onClick={resetImport}
                      >
                        Import Another File
                      </Button>
                    </Box>
                  </Box>
                )}
              </Box>
            </StepContent>
          </Step>
        </Stepper>
      </DialogContent>
    </Dialog>
  );
};

export default ExcelImport; 