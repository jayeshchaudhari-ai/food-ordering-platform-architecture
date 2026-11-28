import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  cartItems: [],
  cartTotal: 0,
  noOfItems: 0,
  showCartPopup: false,
};

const CartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {
    addItems: (state, action) => {
      const payload = action.payload;
      
      // For items with variants/addons, use cartItemId for uniqueness
      // For regular items, use _id
      const itemId = payload.cartItemId || payload._id;
      
      const existingItem = state.cartItems.find(item => {
        if (payload.cartItemId) {
          return item.cartItemId === payload.cartItemId;
        } else {
          return item._id === payload._id && !item.cartItemId;
        }
      });
      
      if (existingItem) {
        existingItem.qty += payload.quantity || 1;
      } else {
        const newItem = { ...payload, qty: payload.quantity || 1 };
        state.cartItems = [...state.cartItems, newItem];
      }
      
      state.noOfItems = state.cartItems.length;
      state.showCartPopup = true;
      state.cartTotal = state.cartItems.reduce((total, item) => {
        const itemPrice = item.totalPrice || (item.DishPrice * item.qty);
        return total + itemPrice;
      }, 0);
    },
    incrementQty: (state, action) => {
      let Dish = state.cartItems.find((p) => (p.cartItemId || p._id) == action.payload);
      if (Dish) {
        Dish.qty += 1;
        // Always recalculate totalPrice
        let basePrice = Dish.selectedVariant ? Dish.selectedVariant.price : Dish.DishPrice;
        let addonPrice = Dish.selectedAddons ? Dish.selectedAddons.reduce((sum, addon) => sum + addon.price, 0) : 0;
        Dish.totalPrice = (basePrice + addonPrice) * Dish.qty;
      }
      state.showCartPopup = true;
      state.cartTotal = state.cartItems.reduce((total, item) => {
        const itemPrice = item.totalPrice || (item.DishPrice * item.qty);
        return total + itemPrice;
      }, 0);
    },
    decrementQty: (state, action) => {
      let Dish = state.cartItems.find((p) => (p.cartItemId || p._id) === action.payload);
      if (Dish) {
        Dish.qty -= 1;
        if (Dish.qty === 0) {
          state.cartItems = state.cartItems.filter((p) => (p.cartItemId || p._id) !== action.payload);
        } else {
          // Always recalculate totalPrice
          let basePrice = Dish.selectedVariant ? Dish.selectedVariant.price : Dish.DishPrice;
          let addonPrice = Dish.selectedAddons ? Dish.selectedAddons.reduce((sum, addon) => sum + addon.price, 0) : 0;
          Dish.totalPrice = (basePrice + addonPrice) * Dish.qty;
        }
      }
      state.showCartPopup = state.cartItems.length > 0;
      state.cartTotal = state.cartItems.reduce((total, item) => {
        const itemPrice = item.totalPrice || (item.DishPrice * item.qty);
        return total + itemPrice;
      }, 0);
    },
    calculateTotal: (state) => {
      state.cartTotal = state.cartItems.reduce((total, item) => {
        const itemPrice = item.totalPrice || (item.DishPrice * item.qty);
        return total + itemPrice;
      }, 0);
    },
    clearCart: (state) => {
      state.cartItems = [];
      state.noOfItems = 0;
      state.cartTotal = 0;
      state.showCartPopup = false;
    },
    toggleCartPopup: (state, action) => {
      state.showCartPopup = action.payload;
    }
  },
});

export const { addItems, incrementQty, decrementQty, calculateTotal, clearCart, toggleCartPopup } = CartSlice.actions;
export default CartSlice.reducer;
