import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  Switch,
  ActivityIndicator,
  Modal,
  Platform,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { storageService } from '../services/storageService';
import { apiService, UserStats, ApiUser } from '../services/apiService';
import { ProfileIcon } from '../components/ProfileIcon';
import { UserPreferences, UserSettings, InteractionStats } from '../types';
import { AIRecommendationService } from '../services/aiRecommendationService';

const EMIRATES_MAP: { [key: string]: string } = {
  'dubai': 'Dubai',
  'abu-dhabi': 'Abu Dhabi',
  'sharjah': 'Sharjah',
  'ajman': 'Ajman',
  'ras-al-khaimah': 'Ras Al Khaimah',
  'fujairah': 'Fujairah',
  'umm-al-quwain': 'Umm Al Quwain',
  'al-ain': 'Al Ain',
};

interface ProfileScreenProps {
  navigation: any;
}

interface AIInsights {
  favoriteColor: string;
  favoriteStyle: string;
  favoriteBrand: string;
  favoriteCategory: string;
  avgPrice: number;
  likeRate: number;
  engagementLevel: 'new' | 'casual' | 'active' | 'engaged';
  topInteractedCategories: string[];
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({ navigation }) => {
  const [settings, setSettings] = useState<UserSettings>({
    emirate: null,
    hasSeenTutorial: false,
    hasCompletedOnboarding: true,
    morningNotificationsEnabled: true,
  });
  const [preferences, setPreferences] = useState<UserPreferences | null>(null);
  const [savedCount, setSavedCount] = useState(0);
  const [backendStats, setBackendStats] = useState<UserStats | null>(null);
  const [currentUser, setCurrentUser] = useState<ApiUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [useBackend, setUseBackend] = useState(false);
  const [isOfflineMode, setIsOfflineMode] = useState(false);
  const [aiInsights, setAIInsights] = useState<AIInsights | null>(null);
  const [interactionStats, setInteractionStats] = useState<InteractionStats | null>(null);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [showGoodbye, setShowGoodbye] = useState(false);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const loadData = async () => {
    setLoading(true);
    setIsOfflineMode(false);
    try {
      const [insights, stats] = await Promise.all([
        AIRecommendationService.getUserInsights(),
        storageService.getInteractionStats(),
      ]);
      setAIInsights(insights);
      setInteractionStats(stats);
      
      const isLoggedIn = await apiService.isLoggedIn();
      if (isLoggedIn) {
        setUseBackend(true);
        const [user, backendUserStats] = await Promise.all([
          apiService.getCurrentUser(),
          apiService.getUserStats()
        ]);
        setCurrentUser(user);
        setBackendStats(backendUserStats);
        if (user) {
          setSettings(prev => ({
            ...prev,
            emirate: user.emirate || null,
            morningNotificationsEnabled: user.notificationsEnabled ?? true,
            hasSeenTutorial: user.hasSeenTutorial ?? false,
            hasCompletedOnboarding: user.hasCompletedOnboarding ?? true,
          }));
          setSavedCount(backendUserStats?.saved || 0);
        }
      } else {
        const userSettings = await storageService.getUserSettings();
        const userPrefs = await storageService.getUserPreferences();
        const liked = await storageService.getLikedAbayas();
        
        setSettings(userSettings);
        setPreferences(userPrefs);
        setSavedCount(liked.length);
        setIsOfflineMode(true);
      }
    } catch (error) {
      console.log('Using local storage due to API error:', error);
      const userSettings = await storageService.getUserSettings();
      const userPrefs = await storageService.getUserPreferences();
      const liked = await storageService.getLikedAbayas();
      
      setSettings(userSettings);
      setPreferences(userPrefs);
      setSavedCount(liked.length);
      setIsOfflineMode(true);
    }
    setLoading(false);
  };

  const handleNotificationToggle = async (value: boolean) => {
    await storageService.setMorningNotifications(value);
    setSettings({ ...settings, morningNotificationsEnabled: value });
    
    if (useBackend) {
      try {
        await apiService.updateUserSettings({ notificationsEnabled: value });
      } catch (error) {
        console.log('Backend notification update failed:', error);
      }
    }
  };

  const handleChangeEmirate = () => {
    navigation.navigate('EmirateSelection');
  };

  const handleLogout = () => {
    setShowLogoutConfirm(true);
  };

  const confirmLogout = async () => {
    setShowLogoutConfirm(false);
    await storageService.logout();
    await apiService.logout();
    setShowGoodbye(true);
  };

  const handleGoodbyeDismiss = () => {
    setShowGoodbye(false);
    navigation.reset({
      index: 0,
      routes: [{ name: 'Splash' }],
    });
  };

  const getTopCategory = (): string => {
    if (!preferences || !preferences.likedCategories) return 'No data yet';
    const categories = Object.entries(preferences.likedCategories) as [string, number][];
    if (categories.length === 0) return 'No data yet';
    categories.sort((a, b) => b[1] - a[1]);
    return categories[0][0];
  };

  const getEmirateDisplay = (): string => {
    if (!settings.emirate) return 'Not set';
    return EMIRATES_MAP[settings.emirate] || settings.emirate;
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.logo}>THE LAMORAH</Text>
        <Text style={styles.title}>Profile</Text>
      </View>

      {isOfflineMode && !loading && (
        <View style={styles.offlineBanner}>
          <Text style={styles.offlineBannerText}>Showing local data</Text>
        </View>
      )}

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#FFD700" />
          <Text style={styles.loadingText}>Loading profile...</Text>
        </View>
      ) : (
      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.section}>
          <View style={styles.avatarContainer}>
            <ProfileIcon
              name={currentUser?.name}
              size={80}
            />
            <Text style={styles.userName}>{currentUser?.name || 'Lamorah User'}</Text>
            {currentUser?.phone && (
              <Text style={styles.userPhone}>{currentUser.phone}</Text>
            )}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Location</Text>
          <TouchableOpacity
            style={styles.settingRow}
            onPress={handleChangeEmirate}
          >
            <View>
              <Text style={styles.settingLabel}>Emirate</Text>
              <Text style={styles.settingValue}>{getEmirateDisplay()}</Text>
            </View>
            <Text style={styles.settingArrow}>→</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Notifications</Text>
          <View style={styles.settingRow}>
            <View>
              <Text style={styles.settingLabel}>Morning weather suggestions</Text>
              <Text style={styles.settingSubtext}>
                Daily abaya recommendations based on weather
              </Text>
            </View>
            <Switch
              value={settings.morningNotificationsEnabled}
              onValueChange={handleNotificationToggle}
              trackColor={{ false: '#333', true: '#FFD700' }}
              thumbColor="#FFF"
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Your Insights</Text>
          
          {aiInsights && (
            <View style={styles.engagementBadge}>
              <Text style={styles.engagementText}>
                {aiInsights.engagementLevel === 'new' ? '✨ New Explorer' :
                 aiInsights.engagementLevel === 'casual' ? '👋 Casual Browser' :
                 aiInsights.engagementLevel === 'active' ? '💫 Active Discoverer' :
                 '💎 Engaged Connoisseur'}
              </Text>
            </View>
          )}
          
          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>{savedCount}</Text>
              <Text style={styles.statLabel}>Abayas Saved</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>
                {interactionStats?.totalInteractions || 
                  (backendStats 
                    ? (backendStats.swipesRight + backendStats.swipesLeft) 
                    : (preferences?.totalSwipes || 0))}
              </Text>
              <Text style={styles.statLabel}>Total Interactions</Text>
            </View>
          </View>

          {backendStats && (
            <View style={styles.statsGrid}>
              <View style={styles.statCard}>
                <Text style={styles.statNumber}>{backendStats.reveals}</Text>
                <Text style={styles.statLabel}>Reveals</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statNumber}>{backendStats.orders}</Text>
                <Text style={styles.statLabel}>Orders</Text>
              </View>
            </View>
          )}

          {aiInsights && (
            <>
              <View style={styles.insightRow}>
                <Text style={styles.insightLabel}>Like Rate</Text>
                <Text style={styles.insightValue}>{aiInsights.likeRate.toFixed(0)}%</Text>
              </View>
              <View style={styles.insightRow}>
                <Text style={styles.insightLabel}>Favorite Category</Text>
                <Text style={styles.insightValue}>{aiInsights.favoriteCategory}</Text>
              </View>
              <View style={styles.insightRow}>
                <Text style={styles.insightLabel}>Favorite Color</Text>
                <Text style={styles.insightValue}>{aiInsights.favoriteColor}</Text>
              </View>
              <View style={styles.insightRow}>
                <Text style={styles.insightLabel}>Favorite Style</Text>
                <Text style={styles.insightValue}>{aiInsights.favoriteStyle}</Text>
              </View>
              {aiInsights.avgPrice > 0 && (
                <View style={styles.insightRow}>
                  <Text style={styles.insightLabel}>Average Price Range</Text>
                  <Text style={styles.insightValue}>AED {aiInsights.avgPrice.toFixed(0)}</Text>
                </View>
              )}
            </>
          )}

          {!aiInsights && (
            <View style={styles.insightRow}>
              <Text style={styles.insightLabel}>Most saved category</Text>
              <Text style={styles.insightValue}>{getTopCategory()}</Text>
            </View>
          )}
        </View>

        <View style={styles.section}>
          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <Text style={styles.logoutText}>Log Out</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>THE LAMORAH</Text>
          <Text style={styles.footerSubtext}>Meet Your Abaya.</Text>
        </View>
      </ScrollView>
      )}

      <Modal
        visible={showLogoutConfirm}
        transparent
        animationType="fade"
        onRequestClose={() => setShowLogoutConfirm(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Log Out</Text>
            <Text style={styles.modalText}>Are you sure you want to log out? Your saved abayas will be cleared.</Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={styles.modalButtonCancel}
                onPress={() => setShowLogoutConfirm(false)}
              >
                <Text style={styles.modalButtonCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.modalButtonLogout}
                onPress={confirmLogout}
              >
                <Text style={styles.modalButtonLogoutText}>Log Out</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={showGoodbye}
        transparent
        animationType="fade"
        onRequestClose={handleGoodbyeDismiss}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.goodbyeEmoji}>💛</Text>
            <Text style={styles.modalTitle}>We're sad to see you go</Text>
            <Text style={styles.modalText}>Hope to see you again soon.</Text>
            <TouchableOpacity 
              style={styles.modalButtonOk}
              onPress={handleGoodbyeDismiss}
            >
              <Text style={styles.modalButtonOkText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    alignItems: 'center',
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#1a1a1a',
  },
  logo: {
    fontSize: 14,
    fontWeight: '300',
    color: '#FFD700',
    letterSpacing: 4,
    marginBottom: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: '300',
    color: '#FFF',
    letterSpacing: 1,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    padding: 24,
    paddingBottom: 100,
  },
  section: {
    marginBottom: 32,
  },
  avatarContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#1a1a1a',
    borderWidth: 2,
    borderColor: '#FFD700',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  avatarText: {
    fontSize: 36,
  },
  userName: {
    fontSize: 20,
    color: '#FFF',
    fontWeight: '300',
    letterSpacing: 1,
  },
  userPhone: {
    fontSize: 14,
    color: '#999',
    fontWeight: '300',
    marginTop: 4,
    letterSpacing: 0.5,
  },
  sectionTitle: {
    fontSize: 12,
    color: '#666',
    fontWeight: '400',
    letterSpacing: 2,
    marginBottom: 16,
    textTransform: 'uppercase',
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#111',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#222',
  },
  settingLabel: {
    fontSize: 16,
    color: '#FFF',
    fontWeight: '300',
    marginBottom: 4,
  },
  settingValue: {
    fontSize: 14,
    color: '#FFD700',
    fontWeight: '300',
  },
  settingSubtext: {
    fontSize: 13,
    color: '#666',
    marginTop: 4,
    maxWidth: 250,
  },
  settingArrow: {
    fontSize: 20,
    color: '#FFD700',
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#111',
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#222',
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 32,
    color: '#FFD700',
    fontWeight: '300',
    marginBottom: 8,
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    fontWeight: '300',
    letterSpacing: 0.5,
  },
  engagementBadge: {
    backgroundColor: 'rgba(255, 215, 0, 0.1)',
    borderWidth: 1,
    borderColor: '#FFD700',
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 16,
    alignSelf: 'center',
    marginBottom: 20,
  },
  engagementText: {
    color: '#FFD700',
    fontSize: 14,
    fontWeight: '400',
    letterSpacing: 0.5,
  },
  insightRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#111',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#222',
    marginBottom: 8,
  },
  insightLabel: {
    fontSize: 14,
    color: '#999',
    fontWeight: '300',
  },
  insightValue: {
    fontSize: 14,
    color: '#FFD700',
    fontWeight: '400',
  },
  logoutButton: {
    paddingVertical: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 12,
  },
  logoutText: {
    fontSize: 16,
    color: '#FF6B6B',
    fontWeight: '400',
    letterSpacing: 1,
  },
  footer: {
    alignItems: 'center',
    marginTop: 40,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#1a1a1a',
  },
  footerText: {
    fontSize: 12,
    color: '#333',
    fontWeight: '300',
    letterSpacing: 4,
    marginBottom: 4,
  },
  footerSubtext: {
    fontSize: 10,
    color: '#333',
    fontWeight: '300',
  },
  offlineBanner: {
    backgroundColor: 'rgba(255, 165, 0, 0.15)',
    paddingVertical: 8,
    paddingHorizontal: 16,
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 165, 0, 0.3)',
  },
  offlineBannerText: {
    color: '#FFA500',
    fontSize: 12,
    fontWeight: '300',
    textAlign: 'center',
    letterSpacing: 0.5,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#999',
    fontSize: 14,
    fontWeight: '300',
    marginTop: 12,
    letterSpacing: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalContent: {
    backgroundColor: '#111',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 340,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#333',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '300',
    color: '#FFF',
    marginBottom: 12,
    letterSpacing: 1,
  },
  modalText: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  modalButtonCancel: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333',
    alignItems: 'center',
  },
  modalButtonCancelText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '300',
  },
  modalButtonLogout: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 8,
    backgroundColor: '#FF6B6B',
    alignItems: 'center',
  },
  modalButtonLogoutText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '400',
  },
  goodbyeEmoji: {
    fontSize: 48,
    marginBottom: 16,
  },
  modalButtonOk: {
    paddingVertical: 14,
    paddingHorizontal: 48,
    borderRadius: 8,
    backgroundColor: '#FFD700',
    alignItems: 'center',
  },
  modalButtonOkText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '500',
  },
});
