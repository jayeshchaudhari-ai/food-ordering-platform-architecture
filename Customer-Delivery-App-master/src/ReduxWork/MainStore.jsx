import { configureStore } from "@reduxjs/toolkit";
import { persistStore, persistReducer, FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER } from 'redux-persist';
import storage from 'redux-persist/lib/storage';

import cartreducers from "./CartSlice";
import userReducer from "./UserSlice"

// Configure persistence for user state
const userPersistConfig = {
  key: 'user',
  storage,
  whitelist: ['userData', 'isLogin'], // Only persist these fields
  version: 1, // Add version for migrations
  migrate: (state) => {
    // Migration function to handle state changes between versions
    // console.log('🔄 Migrating user state...');
    return Promise.resolve(state);
  }
};

// Configure persistence for cart state
const cartPersistConfig = {
  key: 'cart',
  storage,
  whitelist: ['cartItems', 'cartTotal'], // Only persist these fields
  version: 1, // Add version for migrations
  migrate: (state) => {
    // Migration function to handle state changes between versions
    // console.log('🔄 Migrating cart state...');
    return Promise.resolve(state);
  }
};

const persistedUserReducer = persistReducer(userPersistConfig, userReducer);
const persistedCartReducer = persistReducer(cartPersistConfig, cartreducers);

const MainStore = configureStore({
  reducer: {
    cart: persistedCartReducer,
    user: persistedUserReducer
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
      },
    }).concat((store) => (next) => (action) => {
      // Error handling middleware
      try {
        return next(action);
      } catch (error) {
        console.error('❌ Redux middleware error:', error);
        console.error('Action that caused error:', action);
        // Don't propagate the error - let error boundary handle it
        return;
      }
    }),
});

export const persistor = persistStore(MainStore, null, () => {
  // console.log('✅ Redux persist store initialized');
});

// Add error handler for persistor
persistor.subscribe(() => {
  try {
    const state = persistor.getState();
    if (state.bootstrapped) {
      // console.log('✅ Redux state bootstrapped');
    }
  } catch (error) {
    console.error('❌ Error in persistor subscription:', error);
  }
});

export default MainStore;