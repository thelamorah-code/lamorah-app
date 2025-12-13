import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Image,
  SafeAreaView,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Abaya } from '../types';
import { storageService } from '../services/storageService';
import { apiService } from '../services/apiService';

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - 48) / 2;

type TabType = 'saved' | 'rejected';

interface LikedScreenProps {
  navigation: any;
}

export const LikedScreen: React.FC<LikedScreenProps> = ({ navigation }) => {
  const [savedAbayas, setSavedAbayas] = useState<Abaya[]>([]);
  const [rejectedAbayas, setRejectedAbayas] = useState<Abaya[]>([]);
  const [activeTab, setActiveTab] = useState<TabType>('saved');
  const [loading, setLoading] = useState(true);
  const [useBackend, setUseBackend] = useState(false);
  const [isOfflineMode, setIsOfflineMode] = useState(false);

  useFocusEffect(
    useCallback(() => {
      loadAbayas();
    }, [])
  );

  const loadAbayas = async () => {
    setLoading(true);
    setIsOfflineMode(false);
    try {
      const [rejected] = await Promise.all([
        storageService.getRejectedAbayas(),
      ]);
      setRejectedAbayas(rejected);

      const isLoggedIn = await apiService.isLoggedIn();
      if (isLoggedIn) {
        setUseBackend(true);
        const apiAbayas = await apiService.getSavedAbayas();
        if (apiAbayas && apiAbayas.length > 0) {
          const transformed = apiAbayas.map(a => apiService.transformApiAbayaToLocal(a));
          setSavedAbayas(transformed);
        } else {
          const liked = await storageService.getLikedAbayas();
          setSavedAbayas(liked);
          if (liked.length > 0) {
            setIsOfflineMode(true);
          }
        }
      } else {
        const liked = await storageService.getLikedAbayas();
        setSavedAbayas(liked);
        if (liked.length > 0) {
          setIsOfflineMode(true);
        }
      }
    } catch (error) {
      console.log('Using local storage due to API error:', error);
      const liked = await storageService.getLikedAbayas();
      setSavedAbayas(liked);
      const rejected = await storageService.getRejectedAbayas();
      setRejectedAbayas(rejected);
      setIsOfflineMode(true);
    }
    setLoading(false);
  };

  const handleRemove = async (abayaId: string) => {
    await storageService.removeLikedAbaya(abayaId);
    if (useBackend) {
      try {
        await apiService.unsaveAbaya(abayaId);
      } catch (error) {
        console.log('Backend unsave failed:', error);
      }
    }
    loadAbayas();
  };

  const handleRemoveRejected = async (abayaId: string) => {
    await storageService.removeRejectedAbaya(abayaId);
    loadAbayas();
  };

  const handleMoveToSaved = async (abayaId: string) => {
    await storageService.moveRejectedToSaved(abayaId);
    if (useBackend) {
      try {
        await apiService.saveAbaya(abayaId);
      } catch (error) {
        console.log('Backend save failed:', error);
      }
    }
    loadAbayas();
  };

  const renderSavedItem = ({ item }: { item: Abaya }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => navigation.navigate('Detail', { abaya: item })}
      activeOpacity={0.8}
    >
      <Image
        source={{ uri: item.images[0] }}
        style={styles.cardImage}
        resizeMode="cover"
      />
      <View style={styles.cardOverlay} />
      <TouchableOpacity
        style={styles.removeButton}
        onPress={() => handleRemove(item.id)}
      >
        <Text style={styles.removeIcon}>✕</Text>
      </TouchableOpacity>
      <View style={styles.cardContent}>
        <Text style={styles.cardName} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={styles.cardCategory}>{item.category}</Text>
      </View>
    </TouchableOpacity>
  );

  const renderRejectedItem = ({ item }: { item: Abaya }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => navigation.navigate('Detail', { abaya: item })}
      activeOpacity={0.8}
    >
      <Image
        source={{ uri: item.images[0] }}
        style={styles.cardImage}
        resizeMode="cover"
      />
      <View style={styles.cardOverlay} />
      <TouchableOpacity
        style={styles.saveToWishlistButton}
        onPress={() => handleMoveToSaved(item.id)}
      >
        <Text style={styles.saveToWishlistIcon}>♡</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={styles.removeButton}
        onPress={() => handleRemoveRejected(item.id)}
      >
        <Text style={styles.removeIcon}>✕</Text>
      </TouchableOpacity>
      <View style={styles.cardContent}>
        <Text style={styles.cardName} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={styles.cardCategory}>{item.category}</Text>
      </View>
    </TouchableOpacity>
  );

  const currentData = activeTab === 'saved' ? savedAbayas : rejectedAbayas;
  const renderItem = activeTab === 'saved' ? renderSavedItem : renderRejectedItem;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.navigate("SwipeTab")}
        >
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.logo}>THE LAMORAH</Text>
          <Text style={styles.title}>My Collection</Text>
        </View>
        <View style={styles.headerSpacer} />
      </View>

      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'saved' && styles.activeTab]}
          onPress={() => setActiveTab('saved')}
        >
          <Text style={[styles.tabText, activeTab === 'saved' && styles.activeTabText]}>
            Saved ({savedAbayas.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'rejected' && styles.activeTab]}
          onPress={() => setActiveTab('rejected')}
        >
          <Text style={[styles.tabText, activeTab === 'rejected' && styles.activeTabText]}>
            Rejected ({rejectedAbayas.length})
          </Text>
        </TouchableOpacity>
      </View>

      {isOfflineMode && (
        <View style={styles.offlineBanner}>
          <Text style={styles.offlineBannerText}>Showing locally saved abayas</Text>
        </View>
      )}

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#FFD700" />
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      ) : currentData.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>{activeTab === 'saved' ? '♡' : '↩'}</Text>
          <Text style={styles.emptyText}>
            {activeTab === 'saved' ? 'No saved abayas yet' : 'No rejected abayas'}
          </Text>
          <Text style={styles.emptySubtext}>
            {activeTab === 'saved' 
              ? 'Tap the heart icon on cards to save your favorites'
              : 'Rejected abayas appear here for 48 hours'
            }
          </Text>
        </View>
      ) : (
        <FlatList
          data={currentData}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          numColumns={2}
          contentContainerStyle={styles.listContent}
          columnWrapperStyle={styles.columnWrapper}
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 20,
    paddingHorizontal: 20,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#111',
    borderWidth: 1,
    borderColor: '#333',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backIcon: {
    fontSize: 22,
    color: '#FFD700',
  },
  headerCenter: {
    alignItems: 'center',
  },
  headerSpacer: {
    width: 40,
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
  tabContainer: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#1a1a1a',
  },
  tab: {
    flex: 1,
    paddingVertical: 14,
    alignItems: 'center',
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: '#FFD700',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '300',
    color: '#666',
    letterSpacing: 1,
  },
  activeTabText: {
    color: '#FFD700',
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
  listContent: {
    padding: 16,
    paddingBottom: 100,
  },
  columnWrapper: {
    gap: 16,
    marginBottom: 16,
  },
  card: {
    width: CARD_WIDTH,
    height: CARD_WIDTH * 1.4,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#111',
    borderWidth: 1,
    borderColor: '#222',
  },
  cardImage: {
    width: '100%',
    height: '100%',
    backgroundColor: '#1a1a1a',
  },
  cardOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
  removeButton: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  removeIcon: {
    fontSize: 14,
    color: '#FFF',
  },
  saveToWishlistButton: {
    position: 'absolute',
    top: 10,
    left: 10,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 215, 0, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveToWishlistIcon: {
    fontSize: 14,
    color: '#000',
  },
  cardContent: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
  },
  cardName: {
    fontSize: 14,
    fontWeight: '300',
    color: '#FFF',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  cardCategory: {
    fontSize: 11,
    color: '#FFD700',
    fontWeight: '300',
    letterSpacing: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyIcon: {
    fontSize: 60,
    color: '#333',
    marginBottom: 20,
  },
  emptyText: {
    fontSize: 20,
    color: '#FFF',
    fontWeight: '300',
    marginBottom: 12,
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 22,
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
});
