/**
 * Cache Manager Utility
 * Provides functions to manage and clear application cache
 * Used for error recovery when the app encounters white screen issues
 */

/**
 * Clear all redux-persist data from localStorage
 */
export const clearReduxPersistCache = () => {
    try {
        // console.log('🧹 Clearing redux-persist cache...');

        // Clear all persist keys
        const keysToRemove = [];
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && (key.startsWith('persist:') || key === 'user' || key === 'cart')) {
                keysToRemove.push(key);
            }
        }

        keysToRemove.forEach(key => {
            localStorage.removeItem(key);
            // console.log(`🧹 Removed: ${key}`);
        });

        // console.log('✅ Redux-persist cache cleared successfully');
        return true;
    } catch (error) {
        console.error('❌ Error clearing redux-persist cache:', error);
        return false;
    }
};

/**
 * Clear all application cache including localStorage, sessionStorage, and IndexedDB
 */
export const clearAllCache = async () => {
    try {
        // console.log('🧹 Clearing all application cache...');

        // Clear localStorage
        localStorage.clear();
        // console.log('✅ localStorage cleared');

        // Clear sessionStorage
        sessionStorage.clear();
        // console.log('✅ sessionStorage cleared');

        // Clear IndexedDB databases
        if (window.indexedDB) {
            const databases = await window.indexedDB.databases();
            for (const db of databases) {
                if (db.name) {
                    window.indexedDB.deleteDatabase(db.name);
                    // console.log(`✅ IndexedDB cleared: ${db.name}`);
                }
            }
        }

        // Clear Cache API if available
        if ('caches' in window) {
            const cacheNames = await caches.keys();
            await Promise.all(
                cacheNames.map(cacheName => {
                    // console.log(`✅ Cache cleared: ${cacheName}`);
                    return caches.delete(cacheName);
                })
            );
        }

        // console.log('✅ All application cache cleared successfully');
        return true;
    } catch (error) {
        console.error('❌ Error clearing application cache:', error);
        return false;
    }
};

/**
 * Get cache statistics and health information
 */
export const getCacheStats = () => {
    try {
        const stats = {
            localStorage: {
                itemCount: localStorage.length,
                items: [],
                estimatedSize: 0
            },
            sessionStorage: {
                itemCount: sessionStorage.length,
                items: []
            }
        };

        // Get localStorage items
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key) {
                const value = localStorage.getItem(key);
                const size = new Blob([value]).size;
                stats.localStorage.items.push({ key, size });
                stats.localStorage.estimatedSize += size;
            }
        }

        // Get sessionStorage items
        for (let i = 0; i < sessionStorage.length; i++) {
            const key = sessionStorage.key(i);
            if (key) {
                stats.sessionStorage.items.push({ key });
            }
        }

        return stats;
    } catch (error) {
        console.error('❌ Error getting cache stats:', error);
        return null;
    }
};

/**
 * Check if cache is healthy (no corrupted data)
 */
export const checkCacheHealth = () => {
    try {
        // console.log('🔍 Checking cache health...');

        const issues = [];

        // Check redux-persist keys
        const persistKeys = ['persist:user', 'persist:cart'];
        persistKeys.forEach(key => {
            const value = localStorage.getItem(key);
            if (value) {
                try {
                    JSON.parse(value);
                } catch (error) {
                    issues.push(`Corrupted JSON in ${key}`);
                    console.warn(`⚠️ Corrupted data in ${key}`);
                }
            }
        });

        // Check if cache is too large (> 5MB is concerning)
        const stats = getCacheStats();
        if (stats && stats.localStorage.estimatedSize > 5 * 1024 * 1024) {
            issues.push('localStorage size exceeds 5MB');
            console.warn('⚠️ localStorage is very large:', stats.localStorage.estimatedSize);
        }

        if (issues.length === 0) {
            // console.log('✅ Cache health check passed');
            return { healthy: true, issues: [] };
        } else {
            console.log('⚠️ Cache health issues found:', issues);
            return { healthy: false, issues };
        }
    } catch (error) {
        console.error('❌ Error checking cache health:', error);
        return { healthy: false, issues: ['Error checking cache health'] };
    }
};

/**
 * Attempt to repair corrupted cache data
 */
export const repairCache = () => {
    try {
        // console.log('🔧 Attempting to repair cache...');

        const persistKeys = ['persist:user', 'persist:cart'];
        let repaired = false;

        persistKeys.forEach(key => {
            const value = localStorage.getItem(key);
            if (value) {
                try {
                    JSON.parse(value);
                } catch (error) {
                    // console.log(`🔧 Removing corrupted key: ${key}`);
                    localStorage.removeItem(key);
                    repaired = true;
                }
            }
        });

        if (repaired) {
            // console.log('✅ Cache repaired successfully');
        } else {
            // console.log('ℹ️ No repairs needed');
        }

        return repaired;
    } catch (error) {
        console.error('❌ Error repairing cache:', error);
        return false;
    }
};

/**
 * Clear cache and reload the application
 */
export const clearCacheAndReload = async () => {
    try {
        await clearAllCache();
        // console.log('🔄 Reloading application...');
        window.location.reload();
    } catch (error) {
        console.error('❌ Error clearing cache and reloading:', error);
        // Force reload anyway
        window.location.reload();
    }
};

/**
 * Soft reset - only clear redux-persist and reload
 */
export const softReset = () => {
    try {
        clearReduxPersistCache();
        // console.log('🔄 Reloading application...');
        window.location.reload();
    } catch (error) {
        console.error('❌ Error during soft reset:', error);
        window.location.reload();
    }
};
