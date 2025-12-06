import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Animated,
  SafeAreaView,
} from 'react-native';
import Swiper from 'react-native-deck-swiper';
import { SwipeCard } from '../components/SwipeCard';
import { Abaya, AbayaCategory } from '../types';
import { getAbayasByCategory, shuffleAbayas } from '../data/abayaData';
import { storageService } from '../services/storageService';
import { AIRecommendationService } from '../services/aiRecommendationService';

const { width } = Dimensions.get('window');

interface CategorySwipeScreenProps {
  navigation: any;
  route: {
    params: {
      category: AbayaCategory;
    };
  };
}

export const CategorySwipeScreen: React.FC<CategorySwipeScreenProps> = ({
  navigation,
  route,
}) => {
  const { category } = route.params;
  const [cards, setCards] = useState<Abaya[]>([]);
  const [cardIndex, setCardIndex] = useState(0);
  const [savedOverlay, setSavedOverlay] = useState(false);
  const [skippedOverlay, setSkippedOverlay] = useState(false);
  const swiperRef = useRef<any>(null);
  const overlayFade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loadCategoryCards = async () => {
      const categoryAbayas = getAbayasByCategory(category);
      const personalized = await AIRecommendationService.getPersonalizedFeedOrder(categoryAbayas);
      setCards(personalized);
    };
    loadCategoryCards();
  }, [category]);

  const showOverlay = (type: 'saved' | 'skipped') => {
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
      showOverlay('saved');
    }
  };

  const handleSwipeLeft = async (index: number) => {
    const abaya = cards[index];
    if (abaya) {
      await storageService.updateUserPreferences(abaya, false);
      await storageService.saveSwipeData({
        abayaId: abaya.id,
        liked: false,
        timestamp: Date.now(),
      });
      await storageService.trackInteraction(abaya, 'swipe_left');
      showOverlay('skipped');
    }
  };

  const handleSwipedAll = async () => {
    const categoryAbayas = getAbayasByCategory(category);
    const personalized = await AIRecommendationService.getPersonalizedFeedOrder(categoryAbayas);
    setCards(personalized);
    setCardIndex(0);
  };

  const handleReveal = async () => {
    const currentCard = cards[cardIndex];
    if (currentCard) {
      await storageService.trackInteraction(currentCard, 'reveal');
      await storageService.startDetailViewTimer(currentCard.id);
      navigation.navigate('Detail', { abaya: currentCard });
    }
  };

  if (cards.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.backText}>←</Text>
          </TouchableOpacity>
          <Text style={styles.categoryLabel}>Showing: {category}</Text>
          <View style={styles.placeholder} />
        </View>
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No abayas in this collection</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.categoryLabel}>Showing: {category}</Text>
        <View style={styles.placeholder} />
      </View>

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

        <Swiper
          ref={swiperRef}
          cards={cards}
          cardIndex={cardIndex}
          renderCard={(card) => (card ? <SwipeCard abaya={card} /> : null)}
          onSwipedRight={handleSwipeRight}
          onSwipedLeft={handleSwipeLeft}
          onSwipedAll={handleSwipedAll}
          onSwiped={(index) => setCardIndex(index + 1)}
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
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  backButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backText: {
    fontSize: 28,
    color: '#FFD700',
  },
  categoryLabel: {
    fontSize: 14,
    color: '#FFD700',
    fontWeight: '300',
    letterSpacing: 1,
  },
  placeholder: {
    width: 44,
  },
  cardContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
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
    paddingBottom: 40,
    gap: 40,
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
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    color: '#666',
    fontSize: 16,
  },
});
