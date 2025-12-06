export type AbayaCategory = 'Everyday' | 'Occasion' | 'Travel' | 'Couture';

export interface Abaya {
  id: string;
  name: string;
  brand: string;
  price: number;
  fabric: string;
  color: string;
  style: string;
  category: AbayaCategory;
  description: string;
  images: string[];
  tags: string[];
  isMostLiked?: boolean;
  isMostSaved?: boolean;
  isMostGifted?: boolean;
}

export interface UserPreferences {
  likedColors: { [key: string]: number };
  likedStyles: { [key: string]: number };
  likedBrands: { [key: string]: number };
  likedCategories: { [key: string]: number };
  priceRange: { min: number; max: number };
  totalSwipes: number;
  totalLikes: number;
}

export interface SwipeData {
  abayaId: string;
  liked: boolean;
  timestamp: number;
}

export interface TrendData {
  style: string;
  count: number;
  trend: 'rising' | 'falling' | 'stable';
  score: number;
}

export interface Filters {
  colors: string[];
  styles: string[];
  categories: AbayaCategory[];
  priceRange: { min: number; max: number };
}

export interface UserSettings {
  emirate: string | null;
  hasSeenTutorial: boolean;
  hasCompletedOnboarding: boolean;
  morningNotificationsEnabled: boolean;
}
