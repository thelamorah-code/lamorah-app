import axios from 'axios';

export interface WeatherData {
  temp: number;
  condition: string;
  recommendation: string;
}

export class WeatherService {
  private static API_KEY = process.env.EXPO_PUBLIC_WEATHER_API_KEY || '';
  private static BASE_URL = 'https://api.openweathermap.org/data/2.5/weather';

  static async getCurrentWeather(lat: number, lon: number): Promise<WeatherData | null> {
    try {
      if (!this.API_KEY) {
        return this.getMockWeather();
      }

      const response = await axios.get(this.BASE_URL, {
        params: {
          lat,
          lon,
          appid: this.API_KEY,
          units: 'metric'
        }
      });

      const temp = response.data.main.temp;
      const condition = response.data.weather[0].main;

      return {
        temp,
        condition,
        recommendation: this.getRecommendation(temp, condition)
      };
    } catch (error) {
      console.error('Weather API error:', error);
      return this.getMockWeather();
    }
  }

  private static getMockWeather(): WeatherData {
    const temp = 22;
    const condition = 'Clear';
    return {
      temp,
      condition,
      recommendation: this.getRecommendation(temp, condition)
    };
  }

  private static getRecommendation(temp: number, condition: string): string {
    if (temp > 30) {
      return 'Try a lightweight linen or cotton abaya today! Stay cool and comfortable.';
    } else if (temp > 20) {
      return 'Perfect weather for a chiffon or jersey abaya. Light and breezy!';
    } else if (temp > 10) {
      return 'A crepe or nida fabric abaya would be ideal for this temperature.';
    } else {
      return 'Stay warm with a velvet or heavy silk abaya today!';
    }
  }

  static async getAbayaStyleForWeather(temp: number): Promise<string[]> {
    if (temp > 30) {
      return ['Casual', 'Modern'];
    } else if (temp > 20) {
      return ['Modern', 'Classic'];
    } else if (temp > 10) {
      return ['Classic', 'Embroidered'];
    } else {
      return ['Luxury', 'Kimono'];
    }
  }
}
