import AsyncStorage from '@react-native-async-storage/async-storage';
import { Abaya, UserPreferences, SwipeData } from '../types';

const LIKED_ABAYAS_KEY = '@liked_abayas';
const USER_PREFERENCES_KEY = '@user_preferences';
const SWIPE_HISTORY_KEY = '@swipe_history';

export const storageService = {
  async getLikedAbayas(): Promise<Abaya[]> {
    try {
      const data = await AsyncStorage.getItem(LIKED_ABAYAS_KEY);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Error getting liked abayas:', error);
      return [];
    }
  },

  async saveLikedAbaya(abaya: Abaya): Promise<void> {
    try {
      const likedAbayas = await this.getLikedAbayas();
      const exists = likedAbayas.find(a => a.id === abaya.id);
      if (!exists) {
        likedAbayas.push(abaya);
        await AsyncStorage.setItem(LIKED_ABAYAS_KEY, JSON.stringify(likedAbayas));
      }
    } catch (error) {
      console.error('Error saving liked abaya:', error);
    }
  },

  async removeLikedAbaya(abayaId: string): Promise<void> {
    try {
      const likedAbayas = await this.getLikedAbayas();
      const filtered = likedAbayas.filter(a => a.id !== abayaId);
      await AsyncStorage.setItem(LIKED_ABAYAS_KEY, JSON.stringify(filtered));
    } catch (error) {
      console.error('Error removing liked abaya:', error);
    }
  },

  async getUserPreferences(): Promise<UserPreferences> {
    try {
      const data = await AsyncStorage.getItem(USER_PREFERENCES_KEY);
      return data ? JSON.parse(data) : {
        likedColors: {},
        likedStyles: {},
        likedBrands: {},
        priceRange: { min: 0, max: 1000 },
        totalSwipes: 0,
        totalLikes: 0
      };
    } catch (error) {
      console.error('Error getting user preferences:', error);
      return {
        likedColors: {},
        likedStyles: {},
        likedBrands: {},
        priceRange: { min: 0, max: 1000 },
        totalSwipes: 0,
        totalLikes: 0
      };
    }
  },

  async updateUserPreferences(abaya: Abaya, liked: boolean): Promise<void> {
    try {
      const prefs = await this.getUserPreferences();
      
      prefs.totalSwipes += 1;
      
      if (liked) {
        prefs.totalLikes += 1;
        prefs.likedColors[abaya.color] = (prefs.likedColors[abaya.color] || 0) + 1;
        prefs.likedStyles[abaya.style] = (prefs.likedStyles[abaya.style] || 0) + 1;
        prefs.likedBrands[abaya.brand] = (prefs.likedBrands[abaya.brand] || 0) + 1;
      }
      
      await AsyncStorage.setItem(USER_PREFERENCES_KEY, JSON.stringify(prefs));
    } catch (error) {
      console.error('Error updating user preferences:', error);
    }
  },

  async getSwipeHistory(): Promise<SwipeData[]> {
    try {
      const data = await AsyncStorage.getItem(SWIPE_HISTORY_KEY);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Error getting swipe history:', error);
      return [];
    }
  },

  async saveSwipeData(swipeData: SwipeData): Promise<void> {
    try {
      const history = await this.getSwipeHistory();
      history.push(swipeData);
      await AsyncStorage.setItem(SWIPE_HISTORY_KEY, JSON.stringify(history));
    } catch (error) {
      console.error('Error saving swipe data:', error);
    }
  },

  async clearAllData(): Promise<void> {
    try {
      await AsyncStorage.multiRemove([LIKED_ABAYAS_KEY, USER_PREFERENCES_KEY, SWIPE_HISTORY_KEY]);
    } catch (error) {
      console.error('Error clearing data:', error);
    }
  }
};
