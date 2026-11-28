import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { BrowserRouter } from 'react-router-dom'
import MainStore, { persistor } from './ReduxWork/MainStore.jsx'
import { Provider } from 'react-redux'
import { PersistGate } from 'redux-persist/integration/react'
import { SocketProvider } from './context/SocketContext.jsx'
import ErrorBoundary from './Components/ErrorBoundary.jsx'
import { checkCacheHealth, repairCache } from './utils/cacheManager.js'

// Check cache health on startup and repair if needed
const initializeApp = () => {
  try {
    // console.log('🚀 Initializing app...');

    // Check cache health
    const healthCheck = checkCacheHealth();

    if (!healthCheck.healthy) {
      console.warn('⚠️ Cache health issues detected:', healthCheck.issues);
      // console.log('🔧 Attempting automatic repair...');

      // Try to repair cache
      const repaired = repairCache();

      if (repaired) {
        // console.log('✅ Cache repaired successfully');
      } else {
        // console.log('ℹ️ Cache repair not needed or failed');
      }
    } else {
      // console.log('✅ Cache health check passed');
    }
  } catch (error) {
    console.error('❌ Error during app initialization:', error);
    // Continue anyway - error boundary will catch runtime errors
  }
};

// Run initialization
initializeApp();

// Prevent zoom gestures
const preventZoom = () => {
  let lastTouchEnd = 0;

  // Prevent double tap zoom
  document.addEventListener('touchend', (event) => {
    const now = (new Date()).getTime();
    if (now - lastTouchEnd <= 300) {
      event.preventDefault();
    }
    lastTouchEnd = now;
  }, false);

  // Prevent pinch zoom
  document.addEventListener('gesturestart', (event) => {
    event.preventDefault();
  });

  document.addEventListener('gesturechange', (event) => {
    event.preventDefault();
  });

  document.addEventListener('gestureend', (event) => {
    event.preventDefault();
  });

  // Prevent wheel zoom
  document.addEventListener('wheel', (event) => {
    if (event.ctrlKey) {
      event.preventDefault();
    }
  }, { passive: false });

  // Prevent keyboard zoom (Ctrl + Plus/Minus)
  document.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && (event.key === '+' || event.key === '-' || event.key === '=')) {
      event.preventDefault();
    }
  });
};

// Initialize zoom prevention
preventZoom();

// Register Service Worker for notifications and offline support
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .then((registration) => {
        // console.log('✅ Service Worker registered successfully:', registration);

        // Check for updates
        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing;
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              // console.log('🔄 New service worker available');
              // You can show a notification to the user to refresh
            }
          });
        });
      })
      .catch((error) => {
        console.error('❌ Service Worker registration failed:', error);
        // Don't crash the app if service worker fails
        // console.log('ℹ️ App will continue without service worker');
      });
  });
}

// Loading component for PersistGate
const PersistLoading = () => (
  <div style={{
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white',
    fontSize: '1.5rem',
    fontWeight: 600
  }}>
    Loading...
  </div>
);

// Error callback for PersistGate
const onBeforeLift = () => {
  // console.log('✅ Redux state rehydrated successfully');
};

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <Provider store={MainStore}>
        <PersistGate
          loading={<PersistLoading />}
          persistor={persistor}
          onBeforeLift={onBeforeLift}
        >
          <BrowserRouter>
            <SocketProvider>
              <App />
            </SocketProvider>
          </BrowserRouter>
        </PersistGate>
      </Provider>
    </ErrorBoundary>
  </StrictMode>,
)
