import { Abaya, UserPreferences, InteractionStats } from '../types';
import { storageService } from './storageService';

export class AIRecommendationService {
  private static readonly WEIGHTS = {
    likedPreferences: 0.25,
    interactionStats: 0.30,
    categoryAffinity: 0.15,
    priceMatch: 0.10,
    recencyBoost: 0.10,
    engagementDepth: 0.10,
  };

  static async getRecommendationScore(abaya: Abaya): Promise<number> {
    const [prefs, stats, recentInteractions] = await Promise.all([
      storageService.getUserPreferences(),
      storageService.getInteractionStats(),
      storageService.getRecentInteractions(100),
    ]);

    if (prefs.totalSwipes === 0 && stats.totalInteractions === 0) {
      return 0.5;
    }

    let totalScore = 0;

    totalScore += this.calculateLikedPreferencesScore(abaya, prefs) * this.WEIGHTS.likedPreferences;

    totalScore += this.calculateInteractionStatsScore(abaya, stats) * this.WEIGHTS.interactionStats;

    totalScore += this.calculateCategoryAffinityScore(abaya, prefs, stats) * this.WEIGHTS.categoryAffinity;

    totalScore += await this.calculatePriceMatchScore(abaya) * this.WEIGHTS.priceMatch;

    totalScore += this.calculateRecencyBoostScore(abaya, recentInteractions) * this.WEIGHTS.recencyBoost;

    totalScore += this.calculateEngagementDepthScore(abaya, stats) * this.WEIGHTS.engagementDepth;

    return Math.min(1, Math.max(0, totalScore));
  }

  private static calculateLikedPreferencesScore(abaya: Abaya, prefs: UserPreferences): number {
    if (prefs.totalLikes === 0) return 0.5;

    let score = 0;
    let count = 0;

    if (prefs.likedColors[abaya.color]) {
      score += prefs.likedColors[abaya.color] / prefs.totalLikes;
      count++;
    }

    if (prefs.likedStyles[abaya.style]) {
      score += prefs.likedStyles[abaya.style] / prefs.totalLikes;
      count++;
    }

    if (prefs.likedBrands[abaya.brand]) {
      score += prefs.likedBrands[abaya.brand] / prefs.totalLikes;
      count++;
    }

    if (prefs.likedCategories[abaya.category]) {
      score += prefs.likedCategories[abaya.category] / prefs.totalLikes;
      count++;
    }

    return count > 0 ? score / count : 0.5;
  }

  private static calculateInteractionStatsScore(abaya: Abaya, stats: InteractionStats): number {
    if (stats.totalInteractions === 0) return 0.5;

    let score = 0;
    let weights = 0;

    const totalColorInteractions = Object.values(stats.colorInteractions).reduce((a, b) => a + b, 0) || 1;
    if (stats.colorInteractions[abaya.color]) {
      score += (stats.colorInteractions[abaya.color] / totalColorInteractions) * 0.3;
      weights += 0.3;
    }

    const totalStyleInteractions = Object.values(stats.styleInteractions).reduce((a, b) => a + b, 0) || 1;
    if (stats.styleInteractions[abaya.style]) {
      score += (stats.styleInteractions[abaya.style] / totalStyleInteractions) * 0.3;
      weights += 0.3;
    }

    const totalBrandInteractions = Object.values(stats.brandInteractions).reduce((a, b) => a + b, 0) || 1;
    if (stats.brandInteractions[abaya.brand]) {
      score += (stats.brandInteractions[abaya.brand] / totalBrandInteractions) * 0.2;
      weights += 0.2;
    }

    const totalCategoryInteractions = Object.values(stats.categoryInteractions).reduce((a, b) => a + b, 0) || 1;
    if (stats.categoryInteractions[abaya.category]) {
      score += (stats.categoryInteractions[abaya.category] / totalCategoryInteractions) * 0.2;
      weights += 0.2;
    }

    return weights > 0 ? score / weights : 0.5;
  }

  private static calculateCategoryAffinityScore(abaya: Abaya, prefs: UserPreferences, stats: InteractionStats): number {
    const categoryLikes = prefs.likedCategories[abaya.category] || 0;
    const categoryInteractions = stats.categoryInteractions[abaya.category] || 0;
    
    const totalLikes = prefs.totalLikes || 1;
    const totalCategoryInteractions = Object.values(stats.categoryInteractions).reduce((a, b) => a + b, 0) || 1;
    
    const likeRatio = categoryLikes / totalLikes;
    const interactionRatio = categoryInteractions / totalCategoryInteractions;
    
    return (likeRatio + interactionRatio) / 2;
  }

  private static async calculatePriceMatchScore(abaya: Abaya): Promise<number> {
    const avgPrice = await this.getAverageLikedPrice();
    if (avgPrice === 0) return 0.5;

    const priceDiff = Math.abs(abaya.price - avgPrice);
    const tolerance = avgPrice * 0.5;
    
    if (priceDiff <= tolerance) {
      return 1 - (priceDiff / tolerance) * 0.5;
    }
    
    return Math.max(0, 0.5 - (priceDiff - tolerance) / avgPrice);
  }

  private static calculateRecencyBoostScore(abaya: Abaya, recentInteractions: any[]): number {
    const abayaInteractions = recentInteractions.filter(i => i.abayaId === abaya.id);
    
    if (abayaInteractions.length === 0) {
      const similarInteractions = recentInteractions.filter(i => 
        i.metadata?.category === abaya.category || 
        i.metadata?.color === abaya.color ||
        i.metadata?.style === abaya.style
      );
      
      if (similarInteractions.length === 0) return 0.5;
      
      const mostRecent = Math.max(...similarInteractions.map(i => i.timestamp));
      const hoursSince = (Date.now() - mostRecent) / (1000 * 60 * 60);
      
      return Math.max(0.3, 1 - hoursSince / 72);
    }

    const positiveInteractions = abayaInteractions.filter(i => 
      ['swipe_right', 'reveal', 'detail_view', 'save', 'gift', 'buy'].includes(i.type)
    );
    
    const hasNegative = abayaInteractions.some(i => i.type === 'swipe_left');
    
    if (hasNegative && positiveInteractions.length === 0) {
      return 0.1;
    }
    
    return 0.7 + (positiveInteractions.length * 0.1);
  }

  private static calculateEngagementDepthScore(abaya: Abaya, stats: InteractionStats): number {
    const detailViews = stats.detailViews[abaya.id] || 0;
    const viewDuration = stats.viewDurations[abaya.id] || 0;
    const reveals = stats.reveals[abaya.id] || 0;
    
    let score = 0;
    
    score += Math.min(0.3, detailViews * 0.1);
    
    score += Math.min(0.3, viewDuration / 60 * 0.1);
    
    score += Math.min(0.4, reveals * 0.2);
    
    return Math.min(1, score);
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
    
    const result: Abaya[] = [];
    const bucketSize = Math.max(3, Math.floor(scored.length / 4));
    
    for (let i = 0; i < scored.length; i += bucketSize) {
      const bucket = scored.slice(i, i + bucketSize);
      for (let j = bucket.length - 1; j > 0; j--) {
        const k = Math.floor(Math.random() * (j + 1));
        [bucket[j], bucket[k]] = [bucket[k], bucket[j]];
      }
      result.push(...bucket.map(item => item.abaya));
    }
    
    return result;
  }

  static async getTopRecommendations(abayas: Abaya[], count: number = 5): Promise<Abaya[]> {
    const scored = await Promise.all(
      abayas.map(async (abaya) => ({
        abaya,
        score: await this.getRecommendationScore(abaya)
      }))
    );

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, count).map(item => item.abaya);
  }

  static async getUserInsights(): Promise<{
    favoriteColor: string;
    favoriteStyle: string;
    favoriteBrand: string;
    favoriteCategory: string;
    avgPrice: number;
    likeRate: number;
    engagementLevel: 'new' | 'casual' | 'active' | 'engaged';
    topInteractedCategories: string[];
  }> {
    const [prefs, stats] = await Promise.all([
      storageService.getUserPreferences(),
      storageService.getInteractionStats(),
    ]);
    
    const favoriteColor = Object.entries(prefs.likedColors)
      .sort((a, b) => b[1] - a[1])[0]?.[0] || 'None yet';
    
    const favoriteStyle = Object.entries(prefs.likedStyles)
      .sort((a, b) => b[1] - a[1])[0]?.[0] || 'None yet';
    
    const favoriteBrand = Object.entries(prefs.likedBrands)
      .sort((a, b) => b[1] - a[1])[0]?.[0] || 'None yet';

    const favoriteCategory = Object.entries(prefs.likedCategories)
      .sort((a, b) => b[1] - a[1])[0]?.[0] || 'None yet';
    
    const avgPrice = await this.getAverageLikedPrice();
    const likeRate = prefs.totalSwipes > 0 ? (prefs.totalLikes / prefs.totalSwipes) * 100 : 0;

    let engagementLevel: 'new' | 'casual' | 'active' | 'engaged' = 'new';
    if (stats.totalInteractions >= 100) {
      engagementLevel = 'engaged';
    } else if (stats.totalInteractions >= 50) {
      engagementLevel = 'active';
    } else if (stats.totalInteractions >= 10) {
      engagementLevel = 'casual';
    }

    const topInteractedCategories = Object.entries(stats.categoryInteractions)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([cat]) => cat);

    return {
      favoriteColor,
      favoriteStyle,
      favoriteBrand,
      favoriteCategory,
      avgPrice,
      likeRate,
      engagementLevel,
      topInteractedCategories,
    };
  }

  static async getPersonalizedFeedOrder(abayas: Abaya[]): Promise<Abaya[]> {
    const stats = await storageService.getInteractionStats();
    
    if (stats.totalInteractions < 5) {
      return this.shuffleArray([...abayas]);
    }

    return this.sortByRecommendation(abayas);
  }

  private static shuffleArray<T>(array: T[]): T[] {
    const result = [...array];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }
}
