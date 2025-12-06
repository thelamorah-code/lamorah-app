import { Abaya, UserPreferences } from '../types';
import { storageService } from './storageService';

export class AIRecommendationService {
  static async getRecommendationScore(abaya: Abaya): Promise<number> {
    const prefs = await storageService.getUserPreferences();
    
    if (prefs.totalSwipes === 0) {
      return 0.5;
    }

    let score = 0;
    let weights = 0;

    const colorWeight = 0.4;
    const styleWeight = 0.35;
    const brandWeight = 0.15;
    const priceWeight = 0.1;

    if (prefs.likedColors[abaya.color]) {
      const colorPreference = prefs.likedColors[abaya.color] / prefs.totalLikes;
      score += colorPreference * colorWeight;
      weights += colorWeight;
    }

    if (prefs.likedStyles[abaya.style]) {
      const stylePreference = prefs.likedStyles[abaya.style] / prefs.totalLikes;
      score += stylePreference * styleWeight;
      weights += styleWeight;
    }

    if (prefs.likedBrands[abaya.brand]) {
      const brandPreference = prefs.likedBrands[abaya.brand] / prefs.totalLikes;
      score += brandPreference * brandWeight;
      weights += brandWeight;
    }

    const avgLikedPrice = await this.getAverageLikedPrice();
    if (avgLikedPrice > 0) {
      const priceDiff = Math.abs(abaya.price - avgLikedPrice);
      const priceScore = Math.max(0, 1 - (priceDiff / avgLikedPrice));
      score += priceScore * priceWeight;
      weights += priceWeight;
    }

    return weights > 0 ? score / weights : 0.5;
  }

  static async getAverageLikedPrice(): Promise<number> {
    const likedAbayas = await storageService.getLikedAbayas();
    if (likedAbayas.length === 0) return 0;
    
    const total = likedAbayas.reduce((sum, abaya) => sum + abaya.price, 0);
    return total / likedAbayas.length;
  }

  static async sortByRecommendation(abayas: Abaya[]): Promise<Abaya[]> {
    const scored = await Promise.all(
      abayas.map(async (abaya) => ({
        abaya,
        score: await this.getRecommendationScore(abaya)
      }))
    );

    scored.sort((a, b) => b.score - a.score);
    return scored.map(item => item.abaya);
  }

  static async getTopRecommendations(abayas: Abaya[], count: number = 5): Promise<Abaya[]> {
    const sorted = await this.sortByRecommendation(abayas);
    return sorted.slice(0, count);
  }

  static async getUserInsights(): Promise<{
    favoriteColor: string;
    favoriteStyle: string;
    favoriteBrand: string;
    avgPrice: number;
    likeRate: number;
  }> {
    const prefs = await storageService.getUserPreferences();
    
    const favoriteColor = Object.entries(prefs.likedColors)
      .sort((a, b) => b[1] - a[1])[0]?.[0] || 'None yet';
    
    const favoriteStyle = Object.entries(prefs.likedStyles)
      .sort((a, b) => b[1] - a[1])[0]?.[0] || 'None yet';
    
    const favoriteBrand = Object.entries(prefs.likedBrands)
      .sort((a, b) => b[1] - a[1])[0]?.[0] || 'None yet';
    
    const avgPrice = await this.getAverageLikedPrice();
    const likeRate = prefs.totalSwipes > 0 ? (prefs.totalLikes / prefs.totalSwipes) * 100 : 0;

    return {
      favoriteColor,
      favoriteStyle,
      favoriteBrand,
      avgPrice,
      likeRate
    };
  }
}
