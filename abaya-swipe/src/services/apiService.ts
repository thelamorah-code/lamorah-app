import axios, { AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const AUTH_TOKEN_KEY = '@auth_token';
const USER_KEY = '@user';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'https://4da1ece0-d9e0-43b8-ab74-e16a8c5d561f-00-3j7r6aqb31aqq.picard.replit.dev';

export interface ApiUser {
  id: string;
  phone?: string;
  email?: string;
  name?: string;
  emirate?: string;
  isAdmin: boolean;
  notificationsEnabled?: boolean;
  hasSeenTutorial?: boolean;
  hasCompletedOnboarding?: boolean;
}

export interface ApiAbaya {
  id: string;
  name: string;
  brand: string;
  price: number;
  fabric: string;
  color: string;
  style: string;
  category: string;
  description?: string;
  isMostLiked?: boolean;
  isMostSaved?: boolean;
  isMostGifted?: boolean;
  isActive?: boolean;
  images: { id: string; url: string; isPrimary: boolean; order: number }[];
}

export interface UserStats {
  saved: number;
  orders: number;
  reviews: number;
  swipesRight: number;
  swipesLeft: number;
  reveals: number;
}

const api: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    const token = await AsyncStorage.getItem(AUTH_TOKEN_KEY);
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export const apiService = {
  async register(data: { phone?: string; email?: string; password?: string; name?: string; emirate?: string }) {
    const response = await api.post('/api/auth/register', data);
    const { user, token } = response.data;
    await AsyncStorage.setItem(AUTH_TOKEN_KEY, token);
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
    return { user, token };
  },

  async login(data: { phone?: string; email?: string; password?: string }) {
    const response = await api.post('/api/auth/login', data);
    const { user, token } = response.data;
    await AsyncStorage.setItem(AUTH_TOKEN_KEY, token);
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
    return { user, token };
  },

  async facebookLogin(data: { facebookId: string; name?: string; email?: string }) {
    const response = await api.post('/api/auth/facebook', data);
    const { user, token } = response.data;
    await AsyncStorage.setItem(AUTH_TOKEN_KEY, token);
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
    return { user, token };
  },

  async getCurrentUser(): Promise<ApiUser | null> {
    try {
      const response = await api.get('/api/auth/me');
      return response.data;
    } catch (error) {
      return null;
    }
  },

  async getStoredUser(): Promise<ApiUser | null> {
    try {
      const userData = await AsyncStorage.getItem(USER_KEY);
      return userData ? JSON.parse(userData) : null;
    } catch (error) {
      return null;
    }
  },

  async isLoggedIn(): Promise<boolean> {
    const token = await AsyncStorage.getItem(AUTH_TOKEN_KEY);
    return !!token;
  },

  async logout() {
    await AsyncStorage.multiRemove([AUTH_TOKEN_KEY, USER_KEY]);
  },

  async getAbayas(params?: { category?: string; limit?: number; offset?: number }): Promise<ApiAbaya[]> {
    const response = await api.get('/api/abayas', { params });
    return response.data;
  },

  async getPersonalizedFeed(params?: { category?: string; limit?: number }): Promise<ApiAbaya[]> {
    try {
      const response = await api.get('/api/abayas/personalized', { params });
      return response.data;
    } catch (error) {
      const response = await api.get('/api/abayas', { params });
      return response.data;
    }
  },

  async getAbayaById(id: string): Promise<ApiAbaya> {
    const response = await api.get(`/api/abayas/${id}`);
    return response.data;
  },

  async swipeAbaya(id: string, direction: 'left' | 'right') {
    await api.post(`/api/abayas/${id}/swipe`, { direction });
  },

  async saveAbaya(id: string) {
    await api.post(`/api/abayas/${id}/save`);
  },

  async unsaveAbaya(id: string) {
    await api.delete(`/api/abayas/${id}/save`);
  },

  async revealAbaya(id: string) {
    await api.post(`/api/abayas/${id}/reveal`);
  },

  async getSavedAbayas(): Promise<ApiAbaya[]> {
    const response = await api.get('/api/users/saved');
    return response.data;
  },

  async updateUserSettings(data: { 
    emirate?: string; 
    notificationsEnabled?: boolean; 
    hasSeenTutorial?: boolean;
    hasCompletedOnboarding?: boolean;
    name?: string;
  }) {
    const response = await api.patch('/api/users/settings', data);
    return response.data;
  },

  async getUserStats(): Promise<UserStats> {
    const response = await api.get('/api/users/stats');
    return response.data;
  },

  async registerDeviceToken(token: string, platform: string) {
    await api.post('/api/users/device-token', { token, platform });
  },

  transformApiAbayaToLocal(apiAbaya: ApiAbaya) {
    return {
      id: apiAbaya.id,
      name: apiAbaya.name,
      brand: apiAbaya.brand,
      price: apiAbaya.price,
      fabric: apiAbaya.fabric,
      color: apiAbaya.color,
      style: apiAbaya.style,
      category: apiAbaya.category as 'Everyday' | 'Occasion' | 'Travel' | 'Couture',
      description: apiAbaya.description || '',
      images: apiAbaya.images.map(img => img.url),
      tags: [],
      isMostLiked: apiAbaya.isMostLiked,
      isMostSaved: apiAbaya.isMostSaved,
      isMostGifted: apiAbaya.isMostGifted,
    };
  },

  async createGiftOrder(data: {
    abayaId: string;
    recipientName: string;
    recipientPhone: string;
    message?: string;
    notifyNow?: boolean;
    stripeSessionId?: string;
    stripePaymentId?: string;
  }) {
    const response = await api.post('/api/gifts', data);
    return response.data;
  },

  async getGiftSizingInfo(token: string) {
    const response = await api.get(`/api/gifts/sizing/${token}`);
    return response.data;
  },

  async submitGiftMeasurements(token: string, data: {
    height?: number;
    bust?: number;
    shoulder?: number;
    sleeve?: number;
    length?: number;
    notes?: string;
    photoUrl?: string;
  }) {
    const response = await api.post(`/api/gifts/sizing/${token}`, data);
    return response.data;
  },

  async getMyGifts() {
    const response = await api.get('/api/gifts/my-gifts');
    return response.data;
  },

  async requestOpinion(data: {
    abayaId: string;
    friendName: string;
    friendPhone: string;
    message?: string;
  }) {
    let friendId: string;

    try {
      const friendResponse = await api.post('/api/friends', {
        phone: data.friendPhone,
        name: data.friendName,
      });
      friendId = friendResponse.data.friendId || friendResponse.data.id;
    } catch (error: any) {
      if (error.response?.status === 400 && error.response?.data?.error === 'Friend already added') {
        const friendsResponse = await api.get('/api/friends');
        const existingFriend = friendsResponse.data.find(
          (f: any) => f.phone === data.friendPhone || f.friend?.phone === data.friendPhone
        );
        if (existingFriend) {
          friendId = existingFriend.friendId || existingFriend.friend?.id;
        } else {
          throw error;
        }
      } else {
        throw error;
      }
    }

    const response = await api.post('/api/friends/opinion', {
      abayaId: data.abayaId,
      friendId,
      message: data.message,
    });
    return response.data;
  },

  async getReceivedOpinions() {
    const response = await api.get('/api/friends/opinions/received');
    return response.data;
  },

  async respondToOpinion(opinionId: string, response: 'Love it' | 'Not sure' | 'Try something else') {
    const apiResponse = await api.post(`/api/friends/opinions/${opinionId}/respond`, { response });
    return apiResponse.data;
  }
};
