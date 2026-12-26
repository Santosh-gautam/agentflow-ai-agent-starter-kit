import { config } from '../config.js';

const WEATHER_CODE_MAP = {
  0: 'Clear sky ☀️',
  1: 'Mainly clear 🌤️',
  2: 'Partly cloudy ⛅',
  3: 'Overcast ☁️',
  45: 'Foggy 🌫️',
  48: 'Rime fog 🌫️',
  51: 'Light drizzle 🌦️',
  53: 'Moderate drizzle 🌦️',
  55: 'Dense drizzle 🌧️',
  61: 'Slight rain 🌧️',
  63: 'Moderate rain 🌧️',
  65: 'Heavy rain 🌧️',
  71: 'Slight snow 🌨️',
  73: 'Moderate snow 🌨️',
  75: 'Heavy snow ❄️',
  80: 'Rain showers 🌦️',
  95: 'Thunderstorm ⛈️',
};

/**
 * Live Weather Tool powered by Open-Meteo (no API key required).
 */
export const weatherTool = {
  icon: '🌤️',
  source: 'live',
  sampleArgs: { city: 'Mumbai' },
  declaration: {
    name: 'getLiveWeather',
    description: 'Fetch real-time weather information for any city or location in the world.',
    parameters: {
      type: 'OBJECT',
      properties: {
        city: {
          type: 'STRING',
          description: 'The name of the city (e.g., Mumbai, New York, London, Tokyo, Delhi)',
        },
      },
      required: ['city'],
    },
  },
  async execute({ city }) {
    const cleanCity = city.trim();
    try {
      const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cleanCity)}&count=1&language=en&format=json`;
      const geoRes = await fetch(geoUrl, { signal: AbortSignal.timeout(config.FETCH_TIMEOUT_MS) });
      if (!geoRes.ok) {
        return {
          city: cleanCity,
          source: 'live',
          status: 'error',
          error: `Geocoding service returned HTTP ${geoRes.status}.`,
        };
      }

      const geoData = await geoRes.json();
      if (!Array.isArray(geoData.results) || geoData.results.length === 0) {
        return {
          city: cleanCity,
          source: 'live',
          status: 'not_found',
          error: `Could not find coordinates for "${cleanCity}".`,
        };
      }

      const { latitude, longitude, name, country } = geoData.results[0];
      const forecastUrl = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(latitude)}&longitude=${encodeURIComponent(longitude)}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m&timezone=auto`;
      const weatherRes = await fetch(forecastUrl, { signal: AbortSignal.timeout(config.FETCH_TIMEOUT_MS) });
      if (!weatherRes.ok) {
        return {
          city: `${name}, ${country}`,
          source: 'live',
          status: 'error',
          error: `Weather forecast service returned HTTP ${weatherRes.status}.`,
        };
      }

      const weatherData = await weatherRes.json();
      const current = weatherData.current || {};

      return {
        city: country ? `${name}, ${country}` : name,
        temperatureCelsius: current.temperature_2m ?? null,
        apparentTemperature: current.apparent_temperature ?? null,
        humidityPercent: current.relative_humidity_2m ?? null,
        windSpeedKmH: current.wind_speed_10m ?? null,
        condition: WEATHER_CODE_MAP[current.weather_code] || 'Clear/Cloudy ⛅',
        source: 'live',
        status: 'success',
        timestamp: new Date().toISOString(),
      };
    } catch (err) {
      return {
        city: cleanCity,
        source: 'live',
        status: 'error',
        error: err.name === 'TimeoutError'
          ? 'Weather service request timed out.'
          : `Weather lookup failed: ${err.message}`,
      };
    }
  },
};
