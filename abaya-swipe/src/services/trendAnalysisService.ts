import { SwipeData, TrendData } from '../types';
import { storageService } from './storageService';

export class TrendAnalysisService {
  static async analyzeTrends(): Promise<TrendData[]> {
    const history = await storageService.getSwipeHistory();
    
    if (history.length < 10) {
      return [];
    }

    const now = Date.now();
    const oneDayAgo = now - (24 * 60 * 60 * 1000);
    const threeDaysAgo = now - (3 * 24 * 60 * 60 * 1000);
    const oneWeekAgo = now - (7 * 24 * 60 * 60 * 1000);

    const recentSwipes = history.filter(s => s.timestamp > oneDayAgo);
    const mediumSwipes = history.filter(s => s.timestamp > threeDaysAgo && s.timestamp <= oneDayAgo);
    const oldSwipes = history.filter(s => s.timestamp > oneWeekAgo && s.timestamp <= threeDaysAgo);

    const trends: { [key: string]: TrendData } = {};

    const abayaData = await import('../data/abayaData');
    
    [recentSwipes, mediumSwipes, oldSwipes].forEach((swipes, period) => {
      swipes.forEach(swipe => {
        const abaya = abayaData.abayaData.find(a => a.id === swipe.abayaId);
        if (abaya && swipe.liked) {
          if (!trends[abaya.style]) {
            trends[abaya.style] = {
              style: abaya.style,
              count: 0,
              trend: 'stable',
              score: 0
            };
          }
          
          const weight = period === 0 ? 3 : period === 1 ? 2 : 1;
          trends[abaya.style].count += weight;
        }
      });
    });

    const trendArray = Object.values(trends);

    trendArray.forEach(trend => {
      const recentCount = recentSwipes.filter(s => {
        const abaya = abayaData.abayaData.find(a => a.id === s.abayaId);
        return abaya?.style === trend.style && s.liked;
      }).length;

      const oldCount = oldSwipes.filter(s => {
        const abaya = abayaData.abayaData.find(a => a.id === s.abayaId);
        return abaya?.style === trend.style && s.liked;
      }).length;

      if (recentCount > oldCount * 1.5) {
        trend.trend = 'rising';
        trend.score = trend.count * 1.5;
      } else if (oldCount > recentCount * 1.5) {
        trend.trend = 'falling';
        trend.score = trend.count * 0.7;
      } else {
        trend.trend = 'stable';
        trend.score = trend.count;
      }
    });

    return trendArray.sort((a, b) => b.score - a.score);
  }

  static async getTrendingStyles(): Promise<string[]> {
    const trends = await this.analyzeTrends();
    return trends
      .filter(t => t.trend === 'rising')
      .map(t => t.style);
  }

  static async getFadingStyles(): Promise<string[]> {
    const trends = await this.analyzeTrends();
    return trends
      .filter(t => t.trend === 'falling')
      .map(t => t.style);
  }

  static getTrendEmoji(trend: 'rising' | 'falling' | 'stable'): string {
    switch (trend) {
      case 'rising':
        return '📈';
      case 'falling':
        return '📉';
      case 'stable':
        return '➡️';
    }
  }
}
