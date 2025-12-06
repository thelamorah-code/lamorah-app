import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Animated,
  SafeAreaView,
  ActivityIndicator,
} from 'react-native';
import Swiper from 'react-native-deck-swiper';
import { SwipeCard } from '../components/SwipeCard';
import { ProfileIcon } from '../components/ProfileIcon';
import { Abaya } from '../types';
import { abayaData, shuffleAbayas } from '../data/abayaData';
import { storageService } from '../services/storageService';
import { apiService, ApiUser } from '../services/apiService';
import { TutorialOverlay } from '../components/TutorialOverlay';
import { AIRecommendationService } from '../services/aiRecommendationService';

const { width, height } = Dimensions.get('window');

interface SwipeScreenProps {
  navigation: any;
}

export const SwipeScreen: React.FC<SwipeScreenProps> = ({ navigation }) => {
  const [cards, setCards] = useState<Abaya[]>([]);
  const [cardIndex, setCardIndex] = useState(0);
  const [savedOverlay, setSavedOverlay] = useState(false);
  const [skippedOverlay, setSkippedOverlay] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const [loading, setLoading] = useState(true);
  const [useBackend, setUseBackend] = useState(false);
  const [isOfflineMode, setIsOfflineMode] = useState(false);
  const [currentUser, setCurrentUser] = useState<ApiUser | null>(null);
  const swiperRef = useRef<any>(null);
  const overlayFade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    loadCards();
    checkTutorial();
    loadUserData();
  }, []);

  const loadUserData = async () => {
    try {
      const isLoggedIn = await apiService.isLoggedIn();
      if (isLoggedIn) {
        const user = await apiService.getCurrentUser();
        setCurrentUser(user);
      }
    } catch (error) {
      console.log('Failed to load user data:', error);
    }
  };

  const loadCards = useCallback(async () => {
    setLoading(true);
    setIsOfflineMode(false);
    try {
      const isLoggedIn = await apiService.isLoggedIn();
      if (isLoggedIn) {
        setUseBackend(true);
        const apiAbayas = await apiService.getPersonalizedFeed({ limit: 20 });
        if (apiAbayas && apiAbayas.length > 0) {
          const transformed = apiAbayas.map(a => apiService.transformApiAbayaToLocal(a));
          const personalized = await AIRecommendationService.getPersonalizedFeedOrder(transformed);
          setCards(personalized);
        } else {
          const personalized = await AIRecommendationService.getPersonalizedFeedOrder([...abayaData]);
          setCards(personalized);
          setIsOfflineMode(true);
        }
      } else {
        const personalized = await AIRecommendationService.getPersonalizedFeedOrder([...abayaData]);
        setCards(personalized);
        setIsOfflineMode(true);
      }
    } catch (error) {
      console.log('Using local data due to API error:', error);
      const personalized = await AIRecommendationService.getPersonalizedFeedOrder([...abayaData]);
      setCards(personalized);
      setIsOfflineMode(true);
    }
    setCardIndex(0);
    setLoading(false);
  }, []);

  const checkTutorial = async () => {
    const hasSeenTutorial = await storageService.getHasSeenTutorial();
    if (!hasSeenTutorial) {
      setShowTutorial(true);
    }
  };

  const dismissTutorial = async () => {
    setShowTutorial(false);
    await storageService.setHasSeenTutorial(true);
  };

  const showStatusOverlay = (type: 'saved' | 'skipped') => {
    if (type === 'saved') {
      setSavedOverlay(true);
    } else {
      setSkippedOverlay(true);
    }
    
    Animated.sequence([
      Animated.timing(overlayFade, {
        toValue: 1,
        duration: 200,
        useNativeDriver: false,
      }),
      Animated.delay(800),
      Animated.timing(overlayFade, {
        toValue: 0,
        duration: 300,
        useNativeDriver: false,
      }),
    ]).start(() => {
      setSavedOverlay(false);
      setSkippedOverlay(false);
    });
  };

  const handleSwipeRight = async (index: number) => {
    if (showTutorial) {
      await dismissTutorial();
    }
    const abaya = cards[index];
    if (abaya) {
      await storageService.saveLikedAbaya(abaya);
      await storageService.updateUserPreferences(abaya, true);
      await storageService.saveSwipeData({
        abayaId: abaya.id,
        liked: true,
        timestamp: Date.now(),
      });
      await storageService.trackInteraction(abaya, 'swipe_right');
      
      if (useBackend) {
        try {
          await apiService.swipeAbaya(abaya.id, 'right');
          await apiService.saveAbaya(abaya.id);
        } catch (error) {
          console.log('Backend swipe failed:', error);
        }
      }
      
      showStatusOverlay('saved');
    }
  };

  const handleSwipeLeft = async (index: number) => {
    if (showTutorial) {
      await dismissTutorial();
    }
    const abaya = cards[index];
    if (abaya) {
      await storageService.updateUserPreferences(abaya, false);
      await storageService.saveSwipeData({
        abayaId: abaya.id,
        liked: false,
        timestamp: Date.now(),
      });
      await storageService.trackInteraction(abaya, 'swipe_left');
      
      if (useBackend) {
        try {
          await apiService.swipeAbaya(abaya.id, 'left');
        } catch (error) {
          console.log('Backend swipe failed:', error);
        }
      }
      
      showStatusOverlay('skipped');
    }
  };

  const handleSwipedAll = () => {
    loadCards();
  };

  const handleReveal = async () => {
    const currentCard = cards[cardIndex];
    if (currentCard) {
      await storageService.trackInteraction(currentCard, 'reveal');
      await storageService.startDetailViewTimer(currentCard.id);
      
      if (useBackend) {
        try {
          await apiService.revealAbaya(currentCard.id);
        } catch (error) {
          console.log('Backend reveal failed:', error);
        }
      }
      navigation.navigate('Detail', { abaya: currentCard });
    }
  };

  const handleRefreshFeed = () => {
    loadCards();
  };

  const handleDoubleTap = async () => {
    if (cardIndex < cards.length) {
      swiperRef.current?.swipeRight();
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.logo}>THE LAMORAH</Text>
          <Text style={styles.tagline}>Meet Your Abaya.</Text>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity
            style={styles.headerButton}
            onPress={() => navigation.navigate('ExploreCollections')}
          >
            <Text style={styles.headerIcon}>▦</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.headerButton}
            onPress={handleRefreshFeed}
          >
            <Text style={styles.headerIcon}>↻</Text>
          </TouchableOpacity>
          <ProfileIcon
            name={currentUser?.name}
            size={40}
            onPress={() => navigation.navigate('ProfileTab')}
          />
        </View>
      </View>

      {isOfflineMode && (
        <View style={styles.offlineBanner}>
          <Text style={styles.offlineBannerText}>Showing sample collection • Tap ↻ to retry</Text>
        </View>
      )}

      <View style={styles.cardContainer}>
        {savedOverlay && (
          <Animated.View style={[styles.statusOverlay, { opacity: overlayFade }]}>
            <Text style={styles.savedText}>Saved</Text>
          </Animated.View>
        )}
        {skippedOverlay && (
          <Animated.View style={[styles.statusOverlay, { opacity: overlayFade }]}>
            <Text style={styles.skippedText}>Skipped</Text>
          </Animated.View>
        )}

        {loading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#FFD700" />
            <Text style={styles.loadingText}>Loading abayas...</Text>
          </View>
        )}

        {!loading && cards.length > 0 && (
          <Swiper
            ref={swiperRef}
            cards={cards}
            cardIndex={cardIndex}
            renderCard={(card) => (card ? <SwipeCard abaya={card} /> : null)}
            onSwipedRight={handleSwipeRight}
            onSwipedLeft={handleSwipeLeft}
            onSwipedAll={handleSwipedAll}
            onSwiped={(index) => setCardIndex(index + 1)}
            onTapCard={handleDoubleTap}
            backgroundColor="transparent"
            stackSize={3}
            stackSeparation={12}
            animateCardOpacity
            overlayLabels={{
              left: {
                title: 'SKIP',
                style: {
                  label: {
                    backgroundColor: 'transparent',
                    borderColor: '#666',
                    color: '#666',
                    borderWidth: 2,
                    fontSize: 20,
                    fontWeight: '300',
                    padding: 10,
                    borderRadius: 8,
                  },
                  wrapper: {
                    flexDirection: 'column',
                    alignItems: 'flex-end',
                    justifyContent: 'flex-start',
                    marginTop: 30,
                    marginLeft: -30,
                  },
                },
              },
              right: {
                title: 'SAVE',
                style: {
                  label: {
                    backgroundColor: 'transparent',
                    borderColor: '#FFD700',
                    color: '#FFD700',
                    borderWidth: 2,
                    fontSize: 20,
                    fontWeight: '300',
                    padding: 10,
                    borderRadius: 8,
                  },
                  wrapper: {
                    flexDirection: 'column',
                    alignItems: 'flex-start',
                    justifyContent: 'flex-start',
                    marginTop: 30,
                    marginLeft: 30,
                  },
                },
              },
            }}
            containerStyle={styles.swiper}
          />
        )}
      </View>

      <View style={styles.actionsContainer}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => swiperRef.current?.swipeLeft()}
        >
          <Text style={styles.skipIcon}>✕</Text>
          <Text style={styles.actionLabel}>Skip</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, styles.saveButton]}
          onPress={() => swiperRef.current?.swipeRight()}
        >
          <Text style={styles.saveIcon}>♥</Text>
          <Text style={[styles.actionLabel, styles.saveLabelGold]}>Save</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionButton} onPress={handleReveal}>
          <Text style={styles.revealIcon}>👁</Text>
          <Text style={styles.actionLabel}>Reveal</Text>
        </TouchableOpacity>
      </View>

      {showTutorial && <TutorialOverlay onDismiss={dismissTutorial} />}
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
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 16,
  },
  headerLeft: {},
  logo: {
    fontSize: 22,
    fontWeight: '300',
    color: '#FFD700',
    letterSpacing: 4,
  },
  tagline: {
    fontSize: 12,
    color: '#999',
    fontWeight: '300',
    marginTop: 4,
    letterSpacing: 1,
  },
  headerRight: {
    flexDirection: 'row',
    gap: 16,
  },
  headerButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 10,
  },
  headerIcon: {
    fontSize: 20,
    color: '#FFF',
  },
  cardContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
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
  swiper: {
    marginTop: -40,
  },
  statusOverlay: {
    position: 'absolute',
    top: 20,
    left: 0,
    right: 0,
    zIndex: 100,
    alignItems: 'center',
  },
  savedText: {
    color: '#FFD700',
    fontSize: 16,
    fontWeight: '300',
    letterSpacing: 2,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
  },
  skippedText: {
    color: '#999',
    fontSize: 16,
    fontWeight: '300',
    letterSpacing: 2,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
  },
  actionsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: 30,
    gap: 50,
  },
  actionButton: {
    alignItems: 'center',
    gap: 8,
  },
  saveButton: {},
  skipIcon: {
    fontSize: 28,
    color: '#666',
  },
  saveIcon: {
    fontSize: 32,
    color: '#FFD700',
  },
  revealIcon: {
    fontSize: 28,
  },
  actionLabel: {
    fontSize: 12,
    color: '#666',
    fontWeight: '300',
    letterSpacing: 1,
  },
  saveLabelGold: {
    color: '#FFD700',
  },
  offlineBanner: {
    backgroundColor: 'rgba(255, 165, 0, 0.15)',
    paddingVertical: 8,
    paddingHorizontal: 16,
    marginHorizontal: 20,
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
