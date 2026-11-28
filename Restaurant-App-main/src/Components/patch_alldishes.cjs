const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, 'Alldishes.jsx');
let content = fs.readFileSync(filePath, 'utf8');

// 1. Add DiningPrice to initial editFormData
content = content.replace(/DishPrice: 0,/g, 'DishPrice: 0,\n    DiningPrice: 0,');

// 2. Add DiningPrice to formData.append calls
content = content.replace(/formData\.append\('DishPrice', ([^\)]+)\);/g, (match, p1) => {
  return `${match}\n          if (dish.DiningPrice !== undefined) formData.append('DiningPrice', dish.DiningPrice.toString());`;
});

// For the specific edit submit:
content = content.replace(/formData\.append\('DishPrice', editFormData\.DishPrice\.toString\(\)\);/g, 
  "formData.append('DishPrice', editFormData.DishPrice.toString());\n      if(editFormData.DiningPrice !== undefined) formData.append('DiningPrice', editFormData.DiningPrice.toString());");

// 3. Update state population when opening edit modal
content = content.replace(/DishPrice: dish\.DishPrice,/g, 'DishPrice: dish.DishPrice,\n                    DiningPrice: dish.DiningPrice || "",');

// 4. Update the Edit Modal UI to include DiningPrice input
const editInputRegex = /(<TextField[\s\S]*?label="Price"[\s\S]*?value=\{editFormData\.DishPrice\}[\s\S]*?onChange=\{\(e\) => setEditFormData\(\{ \.\.\.editFormData, DishPrice: Number\(e\.target\.value\) \}\)\}[\s\S]*?\/>\s*<\/Grid>)/g;
content = content.replace(editInputRegex, `$1
                  <Grid item xs={12} sm={6}>
                    <TextField
                      label="Dining Price"
                      type="number"
                      fullWidth
                      value={editFormData.DiningPrice}
                      onChange={(e) => setEditFormData({ ...editFormData, DiningPrice: Number(e.target.value) })}
                      InputProps={{
                        startAdornment: <InputAdornment position="start">₹</InputAdornment>,
                        sx: { borderRadius: 2 }
                      }}
                    />
                  </Grid>`);

// Also fix the label of DishPrice to "Online Price"
content = content.replace(/label="Price"/g, 'label="Online Price"');

// 5. Update the display in the list/grid to show Dining Price if available
// This is slightly tricky, let's just find the `₹{dish.DishPrice}` and add dining price context.
content = content.replace(/₹\{dish\.DishPrice\}/g, '₹{dish.DishPrice} (Online) / ₹{dish.DiningPrice || dish.DishPrice} (Dining)');


fs.writeFileSync(filePath, content, 'utf8');
console.log('Successfully patched Alldishes.jsx');
