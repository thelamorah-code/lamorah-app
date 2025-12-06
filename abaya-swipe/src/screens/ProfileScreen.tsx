import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { AIRecommendationService } from '../services/aiRecommendationService';
import { TrendAnalysisService } from '../services/trendAnalysisService';
import { NotificationService } from '../services/notificationService';
import { storageService } from '../services/storageService';
import { TrendData } from '../types';

export const ProfileScreen: React.FC = () => {
  const [insights, setInsights] = useState({
    favoriteColor: 'None yet',
    favoriteStyle: 'None yet',
    favoriteBrand: 'None yet',
    avgPrice: 0,
    likeRate: 0,
  });
  const [trends, setTrends] = useState<TrendData[]>([]);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const loadData = async () => {
    const userInsights = await AIRecommendationService.getUserInsights();
    setInsights(userInsights);

    const trendData = await TrendAnalysisService.analyzeTrends();
    setTrends(trendData.slice(0, 5));
  };

  const handleToggleNotifications = async () => {
    if (!notificationsEnabled) {
      const granted = await NotificationService.requestPermissions();
      if (granted) {
        await NotificationService.scheduleDailyNotification();
        setNotificationsEnabled(true);
        Alert.alert(
          'Notifications Enabled',
          'You will receive daily abaya recommendations every morning at 8 AM!'
        );
      } else {
        Alert.alert(
          'Permission Denied',
          'Please enable notifications in your device settings.'
        );
      }
    } else {
      await NotificationService.cancelAllNotifications();
      setNotificationsEnabled(false);
      Alert.alert('Notifications Disabled', 'Daily recommendations turned off.');
    }
  };

  const handleClearData = () => {
    Alert.alert(
      'Clear All Data',
      'This will delete all your liked abayas, preferences, and swipe history. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            await storageService.clearAllData();
            loadData();
            Alert.alert('Success', 'All data has been cleared.');
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Profile & Insights</Text>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Your Preferences</Text>
          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Favorite Color</Text>
              <Text style={styles.statValue}>{insights.favoriteColor}</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Favorite Style</Text>
              <Text style={styles.statValue}>{insights.favoriteStyle}</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Favorite Brand</Text>
              <Text style={styles.statValue}>{insights.favoriteBrand}</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Avg Price</Text>
              <Text style={styles.statValue}>
                ${insights.avgPrice.toFixed(0)}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Activity Stats</Text>
          <View style={styles.activityCard}>
            <Text style={styles.activityLabel}>Like Rate</Text>
            <View style={styles.progressBar}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${insights.likeRate}%` },
                ]}
              />
            </View>
            <Text style={styles.activityValue}>
              {insights.likeRate.toFixed(1)}%
            </Text>
          </View>
        </View>

        {trends.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Trending Styles</Text>
            {trends.map((trend) => (
              <View key={trend.style} style={styles.trendCard}>
                <Text style={styles.trendEmoji}>
                  {TrendAnalysisService.getTrendEmoji(trend.trend)}
                </Text>
                <View style={styles.trendInfo}>
                  <Text style={styles.trendStyle}>{trend.style}</Text>
                  <Text style={styles.trendLabel}>
                    {trend.trend.toUpperCase()}
                  </Text>
                </View>
                <Text style={styles.trendScore}>{trend.count}</Text>
              </View>
            ))}
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Settings</Text>
          <TouchableOpacity
            style={styles.settingCard}
            onPress={handleToggleNotifications}
          >
            <View style={styles.settingInfo}>
              <Text style={styles.settingTitle}>Daily Notifications</Text>
              <Text style={styles.settingDescription}>
                Get morning abaya recommendations based on weather
              </Text>
            </View>
            <View
              style={[
                styles.toggle,
                notificationsEnabled && styles.toggleActive,
              ]}
            >
              <Text style={styles.toggleText}>
                {notificationsEnabled ? 'ON' : 'OFF'}
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.settingCard, styles.dangerCard]}
            onPress={handleClearData}
          >
            <View style={styles.settingInfo}>
              <Text style={[styles.settingTitle, styles.dangerText]}>
                Clear All Data
              </Text>
              <Text style={styles.settingDescription}>
                Delete all liked items and preferences
              </Text>
            </View>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFD700',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  section: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFF',
    marginBottom: 15,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statCard: {
    backgroundColor: '#1A1A1A',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 12,
    padding: 15,
    width: '48%',
  },
  statLabel: {
    fontSize: 12,
    color: '#999',
    marginBottom: 6,
  },
  statValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFD700',
  },
  activityCard: {
    backgroundColor: '#1A1A1A',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 12,
    padding: 20,
  },
  activityLabel: {
    fontSize: 16,
    color: '#FFF',
    marginBottom: 10,
  },
  progressBar: {
    height: 10,
    backgroundColor: '#333',
    borderRadius: 5,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#FFD700',
  },
  activityValue: {
    fontSize: 14,
    color: '#FFD700',
    textAlign: 'right',
  },
  trendCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1A1A1A',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 12,
    padding: 15,
    marginBottom: 10,
  },
  trendEmoji: {
    fontSize: 24,
    marginRight: 15,
  },
  trendInfo: {
    flex: 1,
  },
  trendStyle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
    marginBottom: 4,
  },
  trendLabel: {
    fontSize: 12,
    color: '#999',
  },
  trendScore: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFD700',
  },
  settingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#1A1A1A',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 12,
    padding: 20,
    marginBottom: 12,
  },
  dangerCard: {
    borderColor: '#E53935',
  },
  settingInfo: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
    marginBottom: 4,
  },
  settingDescription: {
    fontSize: 14,
    color: '#999',
  },
  dangerText: {
    color: '#E53935',
  },
  toggle: {
    backgroundColor: '#333',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 15,
  },
  toggleActive: {
    backgroundColor: '#FFD700',
  },
  toggleText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#000',
  },
});
