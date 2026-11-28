// Weather Service for Live Weather Detection
// Supports multiple weather APIs for redundancy

const WEATHER_API_KEYS = {
  OPENWEATHER: process.env.REACT_APP_OPENWEATHER_API_KEY || 'your_openweather_api_key_here',
  WEATHERAPI: process.env.REACT_APP_WEATHERAPI_KEY || 'your_weatherapi_key_here'
};

// Weather condition mappings
const WEATHER_CONDITIONS = {
  RAIN: ['rain', 'drizzle', 'shower', 'thunderstorm'],
  SNOW: ['snow', 'sleet', 'blizzard'],
  STORM: ['thunderstorm', 'storm', 'hurricane', 'tornado'],
  CLEAR: ['clear', 'sunny', 'partly-cloudy'],
  CLOUDY: ['cloudy', 'overcast', 'fog', 'mist']
};

// Weather severity levels
export const WEATHER_SEVERITY = {
  NONE: 'none',
  LIGHT: 'light',
  MODERATE: 'moderate',
  HEAVY: 'heavy',
  SEVERE: 'severe'
};

// Delivery impact levels
export const DELIVERY_IMPACT = {
  NONE: 'none',
  MINOR: 'minor', // 5-10 min delay
  MODERATE: 'moderate', // 10-20 min delay
  MAJOR: 'major', // 20-30 min delay
  SEVERE: 'severe' // 30+ min delay or unsafe
};

/**
 * Get weather data from OpenWeatherMap API
 */
const getOpenWeatherData = async (lat, lng) => {
  try {
    const response = await fetch(
      `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lng}&appid=${WEATHER_API_KEYS.OPENWEATHER}&units=metric`
    );
    
    if (!response.ok) {
      throw new Error(`OpenWeather API error: ${response.status}`);
    }
    
    const data = await response.json();
    
    return {
      temperature: data.main.temp,
      humidity: data.main.humidity,
      pressure: data.main.pressure,
      windSpeed: data.wind.speed,
      windDirection: data.wind.deg,
      description: data.weather[0].description.toLowerCase(),
      main: data.weather[0].main.toLowerCase(),
      icon: data.weather[0].icon,
      visibility: data.visibility,
      rain: data.rain || { '1h': 0 },
      snow: data.snow || { '1h': 0 },
      timestamp: Date.now()
    };
  } catch (error) {
    console.error('OpenWeather API error:', error);
    throw error;
  }
};

/**
 * Get weather data from WeatherAPI.com (backup)
 */
const getWeatherAPIData = async (lat, lng) => {
  try {
    const response = await fetch(
      `https://api.weatherapi.com/v1/current.json?key=${WEATHER_API_KEYS.WEATHERAPI}&q=${lat},${lng}&aqi=no`
    );
    
    if (!response.ok) {
      throw new Error(`WeatherAPI error: ${response.status}`);
    }
    
    const data = await response.json();
    
    return {
      temperature: data.current.temp_c,
      humidity: data.current.humidity,
      pressure: data.current.pressure_mb,
      windSpeed: data.current.wind_kph / 3.6, // Convert to m/s
      windDirection: data.current.wind_degree,
      description: data.current.condition.text.toLowerCase(),
      main: data.current.condition.text.toLowerCase(),
      icon: data.current.condition.icon,
      visibility: data.current.vis_km * 1000, // Convert to meters
      rain: data.current.precip_mm > 0 ? { '1h': data.current.precip_mm } : { '1h': 0 },
      snow: 0,
      timestamp: Date.now()
    };
  } catch (error) {
    console.error('WeatherAPI error:', error);
    throw error;
  }
};

/**
 * Determine weather severity based on conditions
 */
const getWeatherSeverity = (weatherData) => {
  const { description, main, windSpeed, visibility, rain, snow } = weatherData;
  
  // Check for rain conditions
  const isRaining = WEATHER_CONDITIONS.RAIN.some(condition => 
    description.includes(condition) || main.includes(condition)
  );
  
  // Check for snow conditions
  const isSnowing = WEATHER_CONDITIONS.SNOW.some(condition => 
    description.includes(condition) || main.includes(condition)
  );
  
  // Check for storm conditions
  const isStorming = WEATHER_CONDITIONS.STORM.some(condition => 
    description.includes(condition) || main.includes(condition)
  );
  
  // Determine severity based on conditions
  if (isStorming || windSpeed > 15 || visibility < 1000) {
    return WEATHER_SEVERITY.SEVERE;
  }
  
  if (isRaining && rain['1h'] > 5) {
    return WEATHER_SEVERITY.HEAVY;
  }
  
  if (isRaining && rain['1h'] > 2) {
    return WEATHER_SEVERITY.MODERATE;
  }
  
  if (isRaining || isSnowing || windSpeed > 10) {
    return WEATHER_SEVERITY.LIGHT;
  }
  
  return WEATHER_SEVERITY.NONE;
};

/**
 * Calculate delivery impact based on weather severity
 */
const getDeliveryImpact = (severity) => {
  switch (severity) {
    case WEATHER_SEVERITY.SEVERE:
      return DELIVERY_IMPACT.SEVERE;
    case WEATHER_SEVERITY.HEAVY:
      return DELIVERY_IMPACT.MAJOR;
    case WEATHER_SEVERITY.MODERATE:
      return DELIVERY_IMPACT.MODERATE;
    case WEATHER_SEVERITY.LIGHT:
      return DELIVERY_IMPACT.MINOR;
    default:
      return DELIVERY_IMPACT.NONE;
  }
};

/**
 * Get weather data with fallback APIs
 */
export const getWeatherData = async (lat, lng) => {
  let weatherData = null;
  let error = null;
  
  // Try OpenWeatherMap first
  try {
    weatherData = await getOpenWeatherData(lat, lng);
  } catch (err) {
    error = err;
    console.warn('OpenWeatherMap failed, trying WeatherAPI...');
    
    // Try WeatherAPI as backup
    try {
      weatherData = await getWeatherAPIData(lat, lng);
    } catch (backupErr) {
      console.error('All weather APIs failed:', backupErr);
      throw new Error('Weather service unavailable');
    }
  }
  
  // Add severity and impact analysis
  const severity = getWeatherSeverity(weatherData);
  const deliveryImpact = getDeliveryImpact(severity);
  
  return {
    ...weatherData,
    severity,
    deliveryImpact,
    isRaining: WEATHER_CONDITIONS.RAIN.some(condition => 
      weatherData.description.includes(condition) || weatherData.main.includes(condition)
    ),
    isSnowing: WEATHER_CONDITIONS.SNOW.some(condition => 
      weatherData.description.includes(condition) || weatherData.main.includes(condition)
    ),
    isStorming: WEATHER_CONDITIONS.STORM.some(condition => 
      weatherData.description.includes(condition) || weatherData.main.includes(condition)
    )
  };
};

/**
 * Get weather forecast for next few hours
 */
export const getWeatherForecast = async (lat, lng) => {
  try {
    const response = await fetch(
      `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lng}&appid=${WEATHER_API_KEYS.OPENWEATHER}&units=metric&cnt=8`
    );
    
    if (!response.ok) {
      throw new Error(`Forecast API error: ${response.status}`);
    }
    
    const data = await response.json();
    
    return data.list.map(item => ({
      time: new Date(item.dt * 1000),
      temperature: item.main.temp,
      description: item.weather[0].description,
      main: item.weather[0].main,
      icon: item.weather[0].icon,
      rain: item.rain || { '3h': 0 },
      windSpeed: item.wind.speed,
      humidity: item.main.humidity
    }));
  } catch (error) {
    console.error('Forecast API error:', error);
    throw error;
  }
};

/**
 * Check if weather conditions are safe for delivery
 */
export const isWeatherSafeForDelivery = (weatherData) => {
  const { severity, windSpeed, visibility } = weatherData;
  
  // Unsafe conditions
  if (severity === WEATHER_SEVERITY.SEVERE) return false;
  if (windSpeed > 20) return false; // Very high winds
  if (visibility < 500) return false; // Very poor visibility
  
  return true;
};

/**
 * Get weather-based delivery time adjustment
 */
export const getWeatherDeliveryAdjustment = (weatherData) => {
  const { deliveryImpact } = weatherData;
  
  switch (deliveryImpact) {
    case DELIVERY_IMPACT.SEVERE:
      return { minutes: 45, message: 'Severe weather may cause significant delays' };
    case DELIVERY_IMPACT.MAJOR:
      return { minutes: 25, message: 'Heavy weather may cause delays' };
    case DELIVERY_IMPACT.MODERATE:
      return { minutes: 15, message: 'Weather may cause moderate delays' };
    case DELIVERY_IMPACT.MINOR:
      return { minutes: 8, message: 'Light weather may cause minor delays' };
    default:
      return { minutes: 0, message: 'Normal delivery time expected' };
  }
};

/**
 * Get weather-based delivery fee adjustment
 */
export const getWeatherDeliveryFeeAdjustment = (weatherData, baseFee) => {
  const { severity } = weatherData;
  
  switch (severity) {
    case WEATHER_SEVERITY.SEVERE:
      return { adjustment: 50, reason: 'Severe weather conditions' };
    case WEATHER_SEVERITY.HEAVY:
      return { adjustment: 30, reason: 'Heavy weather conditions' };
    case WEATHER_SEVERITY.MODERATE:
      return { adjustment: 20, reason: 'Moderate weather conditions' };
    case WEATHER_SEVERITY.LIGHT:
      return { adjustment: 10, reason: 'Light weather conditions' };
    default:
      return { adjustment: 0, reason: 'Normal weather conditions' };
  }
};

/**
 * Cache weather data in localStorage
 */
export const cacheWeatherData = (location, weatherData) => {
  try {
    const cacheKey = `weather_${location.lat}_${location.lng}`;
    const cacheData = {
      data: weatherData,
      timestamp: Date.now(),
      expiresAt: Date.now() + (10 * 60 * 1000) // 10 minutes cache
    };
    localStorage.setItem(cacheKey, JSON.stringify(cacheData));
  } catch (error) {
    console.error('Error caching weather data:', error);
  }
};

/**
 * Get cached weather data
 */
export const getCachedWeatherData = (location) => {
  try {
    const cacheKey = `weather_${location.lat}_${location.lng}`;
    const cached = localStorage.getItem(cacheKey);
    
    if (cached) {
      const cacheData = JSON.parse(cached);
      if (Date.now() < cacheData.expiresAt) {
        return cacheData.data;
      }
      // Remove expired cache
      localStorage.removeItem(cacheKey);
    }
    
    return null;
  } catch (error) {
    console.error('Error getting cached weather data:', error);
    return null;
  }
};

/**
 * Get weather data with caching
 */
export const getWeatherDataWithCache = async (lat, lng) => {
  const location = { lat, lng };
  
  // Try to get cached data first
  const cachedData = getCachedWeatherData(location);
  if (cachedData) {
    return cachedData;
  }
  
  // Get fresh data
  const weatherData = await getWeatherData(lat, lng);
  
  // Cache the data
  cacheWeatherData(location, weatherData);
  
  return weatherData;
}; 