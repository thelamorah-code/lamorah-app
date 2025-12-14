import AsyncStorage from '@react-native-async-storage/async-storage';
import { Abaya, UserPreferences, SwipeData, UserSettings, UserInteraction, InteractionStats, InteractionType, CartItem, CartItemSize } from '../types';

const LIKED_ABAYAS_KEY = '@liked_abayas';
const USER_PREFERENCES_KEY = '@user_preferences';
const SWIPE_HISTORY_KEY = '@swipe_history';
const USER_SETTINGS_KEY = '@user_settings';
const USER_INTERACTIONS_KEY = '@user_interactions';
const INTERACTION_STATS_KEY = '@interaction_stats';
const DETAIL_VIEW_START_KEY = '@detail_view_start';
const REJECTED_ABAYAS_KEY = '@rejected_abayas';
const CART_KEY = '@cart';

const REJECTED_EXPIRY_HOURS = 48;

interface RejectedAbaya {
  abaya: Abaya;
  rejectedAt: number;
}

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

  async isAbayaLiked(abayaId: string): Promise<boolean> {
    try {
      const likedAbayas = await this.getLikedAbayas();
      return likedAbayas.some(a => a.id === abayaId);
    } catch (error) {
      console.error('Error checking liked status:', error);
      return false;
    }
  },

  async getUserPreferences(): Promise<UserPreferences> {
    try {
      const data = await AsyncStorage.getItem(USER_PREFERENCES_KEY);
      return data ? JSON.parse(data) : {
        likedColors: {},
        likedStyles: {},
        likedBrands: {},
        likedCategories: {},
        priceRange: { min: 0, max: 5000 },
        totalSwipes: 0,
        totalLikes: 0
      };
    } catch (error) {
      console.error('Error getting user preferences:', error);
      return {
        likedColors: {},
        likedStyles: {},
        likedBrands: {},
        likedCategories: {},
        priceRange: { min: 0, max: 5000 },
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
        prefs.likedCategories[abaya.category] = (prefs.likedCategories[abaya.category] || 0) + 1;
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

  async getUserSettings(): Promise<UserSettings> {
    try {
      const data = await AsyncStorage.getItem(USER_SETTINGS_KEY);
      return data ? JSON.parse(data) : {
        emirate: null,
        hasSeenTutorial: false,
        hasCompletedOnboarding: false,
        morningNotificationsEnabled: true
      };
    } catch (error) {
      console.error('Error getting user settings:', error);
      return {
        emirate: null,
        hasSeenTutorial: false,
        hasCompletedOnboarding: false,
        morningNotificationsEnabled: true
      };
    }
  },

  async updateUserSettings(updates: Partial<UserSettings>): Promise<void> {
    try {
      const settings = await this.getUserSettings();
      const newSettings = { ...settings, ...updates };
      await AsyncStorage.setItem(USER_SETTINGS_KEY, JSON.stringify(newSettings));
    } catch (error) {
      console.error('Error updating user settings:', error);
    }
  },

  async setEmirate(emirate: string): Promise<void> {
    await this.updateUserSettings({ emirate });
  },

  async getEmirate(): Promise<string | null> {
    const settings = await this.getUserSettings();
    return settings.emirate;
  },

  async setHasSeenTutorial(seen: boolean): Promise<void> {
    await this.updateUserSettings({ hasSeenTutorial: seen });
  },

  async getHasSeenTutorial(): Promise<boolean> {
    const settings = await this.getUserSettings();
    return settings.hasSeenTutorial;
  },

  async setOnboardingComplete(complete: boolean): Promise<void> {
    await this.updateUserSettings({ hasCompletedOnboarding: complete });
  },

  async hasCompletedOnboarding(): Promise<boolean> {
    const settings = await this.getUserSettings();
    return settings.hasCompletedOnboarding;
  },

  async setMorningNotifications(enabled: boolean): Promise<void> {
    await this.updateUserSettings({ morningNotificationsEnabled: enabled });
  },

  async getMorningNotificationsEnabled(): Promise<boolean> {
    const settings = await this.getUserSettings();
    return settings.morningNotificationsEnabled;
  },

  async getInteractionStats(): Promise<InteractionStats> {
    try {
      const data = await AsyncStorage.getItem(INTERACTION_STATS_KEY);
      return data ? JSON.parse(data) : {
        totalInteractions: 0,
        detailViews: {},
        viewDurations: {},
        categoryInteractions: {},
        colorInteractions: {},
        styleInteractions: {},
        brandInteractions: {},
        priceRangeInteractions: { low: 0, mid: 0, high: 0 },
        reveals: {},
        shares: 0,
        giftAttempts: 0,
        buyAttempts: 0,
      };
    } catch (error) {
      console.error('Error getting interaction stats:', error);
      return {
        totalInteractions: 0,
        detailViews: {},
        viewDurations: {},
        categoryInteractions: {},
        colorInteractions: {},
        styleInteractions: {},
        brandInteractions: {},
        priceRangeInteractions: { low: 0, mid: 0, high: 0 },
        reveals: {},
        shares: 0,
        giftAttempts: 0,
        buyAttempts: 0,
      };
    }
  },

  async trackInteraction(abaya: Abaya, type: InteractionType, duration?: number): Promise<void> {
    try {
      const interactions = await this.getUserInteractions();
      const stats = await this.getInteractionStats();
      
      const interaction: UserInteraction = {
        abayaId: abaya.id,
        type,
        timestamp: Date.now(),
        duration,
        metadata: {
          category: abaya.category,
          color: abaya.color,
          style: abaya.style,
          brand: abaya.brand,
          price: abaya.price,
        },
      };
      
      interactions.push(interaction);
      
      const maxInteractions = 1000;
      const trimmedInteractions = interactions.length > maxInteractions 
        ? interactions.slice(-maxInteractions) 
        : interactions;
      
      await AsyncStorage.setItem(USER_INTERACTIONS_KEY, JSON.stringify(trimmedInteractions));
      
      stats.totalInteractions += 1;
      
      if (type === 'detail_view') {
        stats.detailViews[abaya.id] = (stats.detailViews[abaya.id] || 0) + 1;
        if (duration) {
          stats.viewDurations[abaya.id] = (stats.viewDurations[abaya.id] || 0) + duration;
        }
      }
      
      if (type === 'reveal') {
        stats.reveals[abaya.id] = (stats.reveals[abaya.id] || 0) + 1;
      }
      
      if (type === 'gift') {
        stats.giftAttempts += 1;
      }
      
      if (type === 'buy') {
        stats.buyAttempts += 1;
      }
      
      if (type === 'share' || type === 'opinion_request') {
        stats.shares += 1;
      }
      
      const positiveInteractions = ['swipe_right', 'reveal', 'detail_view', 'save', 'gift', 'buy', 'share', 'opinion_request'];
      if (positiveInteractions.includes(type)) {
        stats.categoryInteractions[abaya.category] = (stats.categoryInteractions[abaya.category] || 0) + 1;
        stats.colorInteractions[abaya.color] = (stats.colorInteractions[abaya.color] || 0) + 1;
        stats.styleInteractions[abaya.style] = (stats.styleInteractions[abaya.style] || 0) + 1;
        stats.brandInteractions[abaya.brand] = (stats.brandInteractions[abaya.brand] || 0) + 1;
        
        const priceCategory = abaya.price < 500 ? 'low' : abaya.price < 2000 ? 'mid' : 'high';
        stats.priceRangeInteractions[priceCategory] += 1;
      }
      
      await AsyncStorage.setItem(INTERACTION_STATS_KEY, JSON.stringify(stats));
    } catch (error) {
      console.error('Error tracking interaction:', error);
    }
  },

  async getUserInteractions(): Promise<UserInteraction[]> {
    try {
      const data = await AsyncStorage.getItem(USER_INTERACTIONS_KEY);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Error getting user interactions:', error);
      return [];
    }
  },

  async getRecentInteractions(limit: number = 50): Promise<UserInteraction[]> {
    const interactions = await this.getUserInteractions();
    return interactions.slice(-limit);
  },

  async startDetailViewTimer(abayaId: string): Promise<void> {
    try {
      await AsyncStorage.setItem(DETAIL_VIEW_START_KEY, JSON.stringify({
        abayaId,
        startTime: Date.now(),
      }));
    } catch (error) {
      console.error('Error starting detail view timer:', error);
    }
  },

  async endDetailViewTimer(): Promise<{ abayaId: string; duration: number } | null> {
    try {
      const data = await AsyncStorage.getItem(DETAIL_VIEW_START_KEY);
      if (!data) return null;
      
      const { abayaId, startTime } = JSON.parse(data);
      const duration = Math.round((Date.now() - startTime) / 1000);
      
      await AsyncStorage.removeItem(DETAIL_VIEW_START_KEY);
      
      return { abayaId, duration };
    } catch (error) {
      console.error('Error ending detail view timer:', error);
      return null;
    }
  },

  async getRejectedAbayas(): Promise<Abaya[]> {
    try {
      const data = await AsyncStorage.getItem(REJECTED_ABAYAS_KEY);
      if (!data) return [];
      
      const rejectedList: RejectedAbaya[] = JSON.parse(data);
      const now = Date.now();
      const expiryMs = REJECTED_EXPIRY_HOURS * 60 * 60 * 1000;
      
      const validRejected = rejectedList.filter(item => (now - item.rejectedAt) < expiryMs);
      
      if (validRejected.length !== rejectedList.length) {
        await AsyncStorage.setItem(REJECTED_ABAYAS_KEY, JSON.stringify(validRejected));
      }
      
      return validRejected.map(item => item.abaya);
    } catch (error) {
      console.error('Error getting rejected abayas:', error);
      return [];
    }
  },

  async addRejectedAbaya(abaya: Abaya): Promise<void> {
    try {
      const data = await AsyncStorage.getItem(REJECTED_ABAYAS_KEY);
      let rejectedList: RejectedAbaya[] = data ? JSON.parse(data) : [];
      
      const now = Date.now();
      const expiryMs = REJECTED_EXPIRY_HOURS * 60 * 60 * 1000;
      rejectedList = rejectedList.filter(item => (now - item.rejectedAt) < expiryMs);
      
      const exists = rejectedList.find(item => item.abaya.id === abaya.id);
      if (!exists) {
        rejectedList.push({ abaya, rejectedAt: now });
        await AsyncStorage.setItem(REJECTED_ABAYAS_KEY, JSON.stringify(rejectedList));
      }
    } catch (error) {
      console.error('Error adding rejected abaya:', error);
    }
  },

  async removeRejectedAbaya(abayaId: string): Promise<void> {
    try {
      const data = await AsyncStorage.getItem(REJECTED_ABAYAS_KEY);
      if (!data) return;
      
      let rejectedList: RejectedAbaya[] = JSON.parse(data);
      rejectedList = rejectedList.filter(item => item.abaya.id !== abayaId);
      await AsyncStorage.setItem(REJECTED_ABAYAS_KEY, JSON.stringify(rejectedList));
    } catch (error) {
      console.error('Error removing rejected abaya:', error);
    }
  },

  async moveRejectedToSaved(abayaId: string): Promise<void> {
    try {
      const rejected = await this.getRejectedAbayas();
      const abaya = rejected.find(a => a.id === abayaId);
      if (abaya) {
        await this.saveLikedAbaya(abaya);
        await this.removeRejectedAbaya(abayaId);
      }
    } catch (error) {
      console.error('Error moving rejected to saved:', error);
    }
  },

  async clearExpiredRejected(): Promise<void> {
    await this.getRejectedAbayas();
  },

  async clearAllData(): Promise<void> {
    try {
      await AsyncStorage.multiRemove([
        LIKED_ABAYAS_KEY, 
        USER_PREFERENCES_KEY, 
        SWIPE_HISTORY_KEY,
        USER_SETTINGS_KEY,
        USER_INTERACTIONS_KEY,
        INTERACTION_STATS_KEY,
        DETAIL_VIEW_START_KEY,
        REJECTED_ABAYAS_KEY,
      ]);
    } catch (error) {
      console.error('Error clearing data:', error);
    }
  },

  async logout(): Promise<void> {
    await this.clearAllData();
  },

  async getCart(): Promise<CartItem[]> {
    try {
      const data = await AsyncStorage.getItem(CART_KEY);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Error getting cart:', error);
      return [];
    }
  },

  async addToCart(abaya: Abaya, size: CartItemSize): Promise<CartItem> {
    try {
      const cart = await this.getCart();
      const cartItem: CartItem = {
        id: `cart_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        abaya,
        size,
        addedAt: Date.now(),
      };
      cart.push(cartItem);
      await AsyncStorage.setItem(CART_KEY, JSON.stringify(cart));
      return cartItem;
    } catch (error) {
      console.error('Error adding to cart:', error);
      throw error;
    }
  },

  async removeFromCart(cartItemId: string): Promise<void> {
    try {
      const cart = await this.getCart();
      const filtered = cart.filter(item => item.id !== cartItemId);
      await AsyncStorage.setItem(CART_KEY, JSON.stringify(filtered));
    } catch (error) {
      console.error('Error removing from cart:', error);
    }
  },

  async updateCartItemSize(cartItemId: string, size: CartItemSize): Promise<void> {
    try {
      const cart = await this.getCart();
      const index = cart.findIndex(item => item.id === cartItemId);
      if (index !== -1) {
        cart[index].size = size;
        await AsyncStorage.setItem(CART_KEY, JSON.stringify(cart));
      }
    } catch (error) {
      console.error('Error updating cart item size:', error);
    }
  },

  async getCartCount(): Promise<number> {
    try {
      const cart = await this.getCart();
      return cart.length;
    } catch (error) {
      console.error('Error getting cart count:', error);
      return 0;
    }
  },

  async clearCart(): Promise<void> {
    try {
      await AsyncStorage.setItem(CART_KEY, JSON.stringify([]));
    } catch (error) {
      console.error('Error clearing cart:', error);
    }
  },

  async isInCart(abayaId: string): Promise<boolean> {
    try {
      const cart = await this.getCart();
      return cart.some(item => item.abaya.id === abayaId);
    } catch (error) {
      console.error('Error checking cart status:', error);
      return false;
    }
  },

  async setPendingOrderId(orderId: string): Promise<void> {
    try {
      await AsyncStorage.setItem('@pending_order_id', orderId);
    } catch (error) {
      console.error('Error setting pending order ID:', error);
    }
  },

  async getPendingOrderId(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem('@pending_order_id');
    } catch (error) {
      console.error('Error getting pending order ID:', error);
      return null;
    }
  },

  async clearPendingOrderId(): Promise<void> {
    try {
      await AsyncStorage.removeItem('@pending_order_id');
    } catch (error) {
      console.error('Error clearing pending order ID:', error);
    }
  }
};
