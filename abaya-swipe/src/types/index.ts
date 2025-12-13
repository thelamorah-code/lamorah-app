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

export type InteractionType = 'swipe_left' | 'swipe_right' | 'reveal' | 'detail_view' | 'save' | 'unsave' | 'gift' | 'buy' | 'share' | 'opinion_request';

export interface UserInteraction {
  abayaId: string;
  type: InteractionType;
  timestamp: number;
  duration?: number;
  metadata?: {
    category?: AbayaCategory;
    color?: string;
    style?: string;
    brand?: string;
    price?: number;
  };
}

export interface InteractionStats {
  totalInteractions: number;
  detailViews: { [abayaId: string]: number };
  viewDurations: { [abayaId: string]: number };
  categoryInteractions: { [category: string]: number };
  colorInteractions: { [color: string]: number };
  styleInteractions: { [style: string]: number };
  brandInteractions: { [brand: string]: number };
  priceRangeInteractions: { low: number; mid: number; high: number };
  reveals: { [abayaId: string]: number };
  shares: number;
  giftAttempts: number;
  buyAttempts: number;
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

export interface CartItemSize {
  selectedSize: 'XS' | 'S' | 'M' | 'L' | 'XL' | 'custom';
  customHeight?: string;
  customSleeveLength?: string;
  customNotes?: string;
}

export interface CartItem {
  id: string;
  abaya: Abaya;
  size: CartItemSize;
  addedAt: number;
}
