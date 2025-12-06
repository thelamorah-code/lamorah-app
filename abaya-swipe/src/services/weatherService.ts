import axios from 'axios';
import Constants from 'expo-constants';
import { storageService } from './storageService';

const WEATHER_API_KEY = Constants.expoConfig?.extra?.weatherApiKey || '';
const BASE_URL = 'https://api.openweathermap.org/data/2.5/weather';

const EMIRATE_COORDINATES: { [key: string]: { lat: number; lon: number; city: string } } = {
  'dubai': { lat: 25.2048, lon: 55.2708, city: 'Dubai' },
  'abu-dhabi': { lat: 24.4539, lon: 54.3773, city: 'Abu Dhabi' },
  'sharjah': { lat: 25.3463, lon: 55.4209, city: 'Sharjah' },
  'ajman': { lat: 25.4052, lon: 55.5136, city: 'Ajman' },
  'ras-al-khaimah': { lat: 25.7895, lon: 55.9432, city: 'Ras Al Khaimah' },
  'fujairah': { lat: 25.1288, lon: 56.3265, city: 'Fujairah' },
  'umm-al-quwain': { lat: 25.5647, lon: 55.5552, city: 'Umm Al Quwain' },
  'al-ain': { lat: 24.2075, lon: 55.7447, city: 'Al Ain' },
};

export interface WeatherData {
  temperature: number;
  description: string;
  humidity: number;
  icon: string;
  city: string;
  recommendation: string;
}

const getWeatherRecommendation = (temp: number): string => {
  if (temp > 40) {
    return 'Extremely hot today. Opt for the lightest fabrics like chiffon or thin crepe. Stay cool and elegant.';
  } else if (temp > 35) {
    return 'Very hot conditions. Lightweight fabrics like linen or cotton would be perfect. Consider lighter colors.';
  } else if (temp > 30) {
    return 'Warm weather ahead. Cotton and jersey fabrics offer comfort with style. Great day for everyday abayas.';
  } else if (temp > 25) {
    return 'Pleasant weather today. Any fabric works well. Perfect for trying something new from our collection.';
  } else if (temp > 20) {
    return 'Mild and comfortable. Consider layered abayas or medium-weight fabrics for elegance.';
  } else {
    return 'Cool weather expected. Velvet or heavier fabrics would be ideal. Stay warm in style.';
  }
};

const getMockWeatherData = (emirate: string): WeatherData => {
  const coords = EMIRATE_COORDINATES[emirate] || EMIRATE_COORDINATES['dubai'];
  const mockTemp = 32 + Math.floor(Math.random() * 10);
  
  return {
    temperature: mockTemp,
    description: 'Clear sky',
    humidity: 45,
    icon: '01d',
    city: coords.city,
    recommendation: getWeatherRecommendation(mockTemp),
  };
};

export const WeatherService = {
  async getCurrentWeather(): Promise<WeatherData> {
    try {
      const emirate = await storageService.getEmirate();
      const emirateKey = emirate || 'dubai';
      const coords = EMIRATE_COORDINATES[emirateKey];

      if (!coords) {
        return getMockWeatherData('dubai');
      }

      if (!WEATHER_API_KEY) {
        console.log('No weather API key, using mock data');
        return getMockWeatherData(emirateKey);
      }

      const response = await axios.get(BASE_URL, {
        params: {
          lat: coords.lat,
          lon: coords.lon,
          appid: WEATHER_API_KEY,
          units: 'metric',
        },
      });

      const data = response.data;
      const temp = Math.round(data.main.temp);

      return {
        temperature: temp,
        description: data.weather[0]?.description || 'Clear',
        humidity: data.main.humidity,
        icon: data.weather[0]?.icon || '01d',
        city: coords.city,
        recommendation: getWeatherRecommendation(temp),
      };
    } catch (error) {
      console.error('Error fetching weather:', error);
      const emirate = await storageService.getEmirate();
      return getMockWeatherData(emirate || 'dubai');
    }
  },

  async getNotificationMessage(): Promise<string> {
    const weather = await this.getCurrentWeather();
    return `Good morning from THE LAMORAH! It's ${weather.temperature}°C in ${weather.city}. ${weather.recommendation}`;
  },

  getEmirateCoordinates(emirate: string): { lat: number; lon: number } | null {
    return EMIRATE_COORDINATES[emirate] || null;
  },
};
