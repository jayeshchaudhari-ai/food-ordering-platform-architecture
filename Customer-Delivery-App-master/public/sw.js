// Service Worker for New Regal Palace Food Delivery App
// This service worker handles browser notifications and background sync

const CACHE_VERSION = 'v4'; // Increment this to force cache refresh
const CACHE_NAME = `new-regal-palace-${CACHE_VERSION}`;
const urlsToCache = [
  '/',
  '/index.html',
  '/food-icon.svg',
  '/notification.mp3',
  '/videoplayback.m4a'
];

// Install event - cache resources
self.addEventListener('install', (event) => {
  console.log('🔧 Service Worker installing...');
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('📦 Opened cache:', CACHE_NAME);
        // Use addAll with error handling for each resource
        return Promise.allSettled(
          urlsToCache.map(url =>
            cache.add(url).catch(err => {
              console.warn(`⚠️ Failed to cache ${url}:`, err);
              return null;
            })
          )
        );
      })
      .then(() => {
        console.log('✅ Service Worker installed successfully');
        return self.skipWaiting();
      })
      .catch((error) => {
        console.error('❌ Service Worker installation failed:', error);
        // Don't fail silently - still skip waiting to activate
        return self.skipWaiting();
      })
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  console.log('🚀 Service Worker activating...');
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            if (cacheName !== CACHE_NAME) {
              console.log('🗑️ Deleting old cache:', cacheName);
              return caches.delete(cacheName);
            }
          })
        );
      })
      .then(() => {
        console.log('✅ Service Worker activated successfully');
        return self.clients.claim();
      })
      .catch((error) => {
        console.error('❌ Service Worker activation error:', error);
        // Still claim clients even if cache cleanup fails
        return self.clients.claim();
      })
  );
});

// Fetch event - serve from cache if available, with better error handling
self.addEventListener('fetch', (event) => {
  // Skip non-GET requests
  if (event.request.method !== 'GET') {
    return;
  }

  // Skip API requests - always fetch fresh
  if (event.request.url.includes('/api/')) {
    return;
  }

  // Network First strategy for navigation requests (HTML pages)
  if (event.request.mode === 'navigate' || event.request.destination === 'document') {
    event.respondWith(
      fetch(event.request)
        .then((networkResponse) => {
          // Cache the fresh version
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME)
            .then((cache) => {
              cache.put(event.request, responseToCache);
            })
            .catch((error) => {
              console.warn('⚠️ Failed to cache response:', error);
            });
          return networkResponse;
        })
        .catch((error) => {
          console.log('⚠️ Network failed, falling back to cache:', error);
          return caches.match(event.request)
            .then((cachedResponse) => {
              if (cachedResponse) {
                return cachedResponse;
              }
              // If no cache, return offline page
              return caches.match('/index.html');
            });
        })
    );
    return;
  }

  // Cache First strategy for static assets
  event.respondWith(
    caches.match(event.request)
      .then((response) => {
        // Return cached version if available
        if (response) {
          // console.log('📦 Serving from cache:', event.request.url);
          return response;
        }

        // Fetch from network
        return fetch(event.request)
          .then((networkResponse) => {
            // Cache successful responses
            if (networkResponse && networkResponse.status === 200) {
              const responseToCache = networkResponse.clone();
              caches.open(CACHE_NAME)
                .then((cache) => {
                  cache.put(event.request, responseToCache);
                })
                .catch((error) => {
                  console.warn('⚠️ Failed to cache response:', error);
                });
            }
            return networkResponse;
          })
          .catch((error) => {
            console.warn('⚠️ Fetch failed:', error);

            // For other resources, return error
            return new Response('Network error', {
              status: 408,
              headers: { 'Content-Type': 'text/plain' }
            });
          });
      })
      .catch((error) => {
        console.error('❌ Cache match error:', error);
        // Fallback to network
        return fetch(event.request);
      })
  );
});

// Push event - handle push notifications
self.addEventListener('push', (event) => {
  console.log('📨 Push event received:', event);

  let notificationData = {
    title: 'New Regal Palace',
    body: 'You have a new order update!',
    icon: '/food-icon.svg',
    badge: '/food-icon.svg',
    data: {
      url: '/orders',
      timestamp: new Date().toISOString()
    }
  };

  // Parse push data if available
  if (event.data) {
    try {
      const data = event.data.json();
      notificationData = {
        ...notificationData,
        ...data
      };
    } catch (error) {
      console.log('📨 Using default notification data');
    }
  }

  const options = {
    body: notificationData.body,
    icon: notificationData.icon,
    badge: notificationData.badge,
    data: notificationData.data,
    requireInteraction: false,
    silent: false,
    tag: `order-${Date.now()}`,
    actions: [
      {
        action: 'view',
        title: 'View Order',
        icon: '/food-icon.svg'
      },
      {
        action: 'close',
        title: 'Close',
        icon: '/food-icon.svg'
      }
    ]
  };

  event.waitUntil(
    self.registration.showNotification(notificationData.title, options)
      .catch((error) => {
        console.error('❌ Failed to show notification:', error);
      })
  );
});

// Notification click event
self.addEventListener('notificationclick', (event) => {
  console.log('🖱️ Notification clicked:', event);

  event.notification.close();

  if (event.action === 'view') {
    // Open orders page
    event.waitUntil(
      clients.openWindow('/orders')
        .catch((error) => {
          console.error('❌ Failed to open window:', error);
        })
    );
  } else if (event.action === 'close') {
    // Just close the notification
    event.notification.close();
  } else {
    // Default click behavior - open orders page
    event.waitUntil(
      clients.openWindow('/orders')
        .catch((error) => {
          console.error('❌ Failed to open window:', error);
        })
    );
  }
});

// Notification close event
self.addEventListener('notificationclose', (event) => {
  console.log('❌ Notification closed:', event);
});

// Background sync event
self.addEventListener('sync', (event) => {
  console.log('🔄 Background sync event:', event);

  if (event.tag === 'order-sync') {
    event.waitUntil(
      // Handle background sync for orders
      Promise.resolve(console.log('🔄 Syncing orders in background...'))
        .catch((error) => {
          console.error('❌ Background sync failed:', error);
        })
    );
  }
});

// Message event - handle messages from main thread
self.addEventListener('message', (event) => {
  console.log('💬 Message received in service worker:', event.data);

  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }

  if (event.data && event.data.type === 'SHOW_NOTIFICATION') {
    const { title, body, icon, data, requireInteraction = false, silent = false } = event.data;

    const options = {
      body,
      icon: icon || '/food-icon.svg',
      badge: '/food-icon.svg',
      data: data || { url: '/orders' },
      requireInteraction,
      silent,
      tag: `order-${Date.now()}`,
      actions: [
        {
          action: 'view',
          title: 'View Order',
          icon: '/food-icon.svg'
        },
        {
          action: 'close',
          title: 'Close',
          icon: '/food-icon.svg'
        }
      ]
    };

    event.waitUntil(
      self.registration.showNotification(title, options)
        .catch((error) => {
          console.error('❌ Failed to show notification:', error);
        })
    );
  }

  // Handle cache clear request
  if (event.data && event.data.type === 'CLEAR_CACHE') {
    event.waitUntil(
      caches.keys()
        .then((cacheNames) => {
          return Promise.all(
            cacheNames.map((cacheName) => {
              console.log('🗑️ Clearing cache:', cacheName);
              return caches.delete(cacheName);
            })
          );
        })
        .then(() => {
          console.log('✅ All caches cleared');
          // Notify the client
          event.ports[0].postMessage({ success: true });
        })
        .catch((error) => {
          console.error('❌ Failed to clear caches:', error);
          event.ports[0].postMessage({ success: false, error: error.message });
        })
    );
  }
});

// Error handling
self.addEventListener('error', (event) => {
  console.error('❌ Service Worker error:', event.error);
});

self.addEventListener('unhandledrejection', (event) => {
  console.error('❌ Service Worker unhandled rejection:', event.reason);
});

console.log('🔧 Service Worker script loaded');