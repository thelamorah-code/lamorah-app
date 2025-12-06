export interface Abaya {
  id: string;
  name: string;
  brand: string;
  price: number;
  fabric: string;
  color: string;
  style: string;
  description: string;
  images: string[];
  tags: string[];
}

export interface UserPreferences {
  likedColors: { [key: string]: number };
  likedStyles: { [key: string]: number };
  likedBrands: { [key: string]: number };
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
  priceRange: { min: number; max: number };
}
