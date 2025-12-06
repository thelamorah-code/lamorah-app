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

interface LikedScreenProps {
  navigation: any;
}

export const LikedScreen: React.FC<LikedScreenProps> = ({ navigation }) => {
  const [savedAbayas, setSavedAbayas] = useState<Abaya[]>([]);
  const [loading, setLoading] = useState(true);
  const [useBackend, setUseBackend] = useState(false);
  const [isOfflineMode, setIsOfflineMode] = useState(false);

  useFocusEffect(
    useCallback(() => {
      loadSavedAbayas();
    }, [])
  );

  const loadSavedAbayas = async () => {
    setLoading(true);
    setIsOfflineMode(false);
    try {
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
    loadSavedAbayas();
  };

  const renderItem = ({ item }: { item: Abaya }) => (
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

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.logo}>THE LAMORAH</Text>
        <Text style={styles.title}>Saved Abayas</Text>
      </View>

      {isOfflineMode && (
        <View style={styles.offlineBanner}>
          <Text style={styles.offlineBannerText}>Showing locally saved abayas</Text>
        </View>
      )}

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#FFD700" />
          <Text style={styles.loadingText}>Loading saved abayas...</Text>
        </View>
      ) : savedAbayas.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>♡</Text>
          <Text style={styles.emptyText}>No saved abayas yet</Text>
          <Text style={styles.emptySubtext}>
            Start swiping to discover your perfect abaya
          </Text>
        </View>
      ) : (
        <FlatList
          data={savedAbayas}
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
