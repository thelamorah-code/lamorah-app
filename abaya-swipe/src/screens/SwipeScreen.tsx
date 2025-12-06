import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Animated,
  Alert
} from 'react-native';
import Swiper from 'react-native-deck-swiper';
import { AbayaCard } from '../components/AbayaCard';
import { Abaya, Filters } from '../types';
import { abayaData, filterAbayas } from '../data/abayaData';
import { storageService } from '../services/storageService';
import { AIRecommendationService } from '../services/aiRecommendationService';

const { width } = Dimensions.get('window');

interface SwipeScreenProps {
  navigation: any;
}

export const SwipeScreen: React.FC<SwipeScreenProps> = ({ navigation }) => {
  const [cards, setCards] = useState<Abaya[]>(abayaData);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [filters, setFilters] = useState<Filters>({
    colors: [],
    styles: [],
    priceRange: { min: 0, max: 1000 }
  });
  const swiperRef = useRef<any>(null);
  const scaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    applyFilters();
  }, []);

  const applyFilters = async () => {
    let filtered = filterAbayas(filters);
    
    if (filtered.length > 0) {
      filtered = await AIRecommendationService.sortByRecommendation(filtered);
    }
    
    setCards(filtered.length > 0 ? filtered : abayaData);
    setCurrentIndex(0);
  };

  const handleSwipeRight = async (cardIndex: number) => {
    const abaya = cards[cardIndex];
    await storageService.saveLikedAbaya(abaya);
    await storageService.updateUserPreferences(abaya, true);
    await storageService.saveSwipeData({
      abayaId: abaya.id,
      liked: true,
      timestamp: Date.now()
    });

    animateButton('like');
  };

  const handleSwipeLeft = async (cardIndex: number) => {
    const abaya = cards[cardIndex];
    await storageService.updateUserPreferences(abaya, false);
    await storageService.saveSwipeData({
      abayaId: abaya.id,
      liked: false,
      timestamp: Date.now()
    });

    animateButton('nope');
  };

  const handleSwipeAll = () => {
    Alert.alert(
      'No more abayas! 🎉',
      'You\'ve seen all available abayas. Check your liked items or adjust filters!',
      [
        { text: 'View Liked', onPress: () => navigation.navigate('Liked') },
        { text: 'Reset', onPress: () => setCurrentIndex(0) }
      ]
    );
  };

  const animateButton = (type: 'like' | 'nope') => {
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 1.3,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const openFilters = () => {
    navigation.navigate('Filters', {
      currentFilters: filters,
      onApplyFilters: (newFilters: Filters) => {
        setFilters(newFilters);
        applyFilters();
      }
    });
  };

  if (cards.length === 0) {
    return (
      <View style={styles.container}>
        <Text style={styles.emptyText}>No abayas match your filters</Text>
        <TouchableOpacity style={styles.filterButton} onPress={openFilters}>
          <Text style={styles.filterButtonText}>Adjust Filters</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Abaya Swipe</Text>
        <TouchableOpacity style={styles.filterIcon} onPress={openFilters}>
          <Text style={styles.filterIconText}>⚙️</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.cardContainer}>
        <Swiper
          ref={swiperRef}
          cards={cards}
          renderCard={(card) => card ? <AbayaCard abaya={card} /> : null}
          onSwipedLeft={handleSwipeLeft}
          onSwipedRight={handleSwipeRight}
          onSwipedAll={handleSwipeAll}
          cardIndex={currentIndex}
          backgroundColor="transparent"
          stackSize={3}
          stackSeparation={15}
          overlayLabels={{
            left: {
              title: 'NOPE',
              style: {
                label: {
                  backgroundColor: '#000',
                  borderColor: '#E5E5E5',
                  color: '#E5E5E5',
                  borderWidth: 2,
                  fontSize: 24,
                  fontWeight: 'bold',
                  padding: 10,
                  borderRadius: 10,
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
              title: 'LIKE',
              style: {
                label: {
                  backgroundColor: '#000',
                  borderColor: '#FFD700',
                  color: '#FFD700',
                  borderWidth: 2,
                  fontSize: 24,
                  fontWeight: 'bold',
                  padding: 10,
                  borderRadius: 10,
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
          animateOverlayLabelsOpacity
          animateCardOpacity
          swipeBackCard
          containerStyle={styles.swiper}
        />
      </View>

      <View style={styles.buttonsContainer}>
        <TouchableOpacity
          style={[styles.button, styles.nopeButton]}
          onPress={() => swiperRef.current?.swipeLeft()}
        >
          <Text style={styles.buttonText}>✕</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.infoButton]}
          onPress={() => {
            const currentCard = cards[currentIndex];
            if (currentCard) {
              navigation.navigate('Detail', { abaya: currentCard });
            }
          }}
        >
          <Text style={styles.buttonText}>ℹ️</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.likeButton]}
          onPress={() => swiperRef.current?.swipeRight()}
        >
          <Text style={styles.buttonText}>♥</Text>
        </TouchableOpacity>
      </View>
    </View>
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
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFD700',
  },
  filterIcon: {
    padding: 10,
  },
  filterIconText: {
    fontSize: 24,
  },
  cardContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  swiper: {
    marginTop: -50,
  },
  buttonsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: 40,
    gap: 20,
  },
  button: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  nopeButton: {
    backgroundColor: '#FFF',
    borderWidth: 2,
    borderColor: '#E5E5E5',
  },
  infoButton: {
    backgroundColor: '#4A90E2',
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  likeButton: {
    backgroundColor: '#FFD700',
  },
  buttonText: {
    fontSize: 30,
    fontWeight: 'bold',
  },
  emptyText: {
    color: '#FFF',
    fontSize: 18,
    textAlign: 'center',
    marginTop: 100,
  },
  filterButton: {
    backgroundColor: '#FFD700',
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 25,
    marginTop: 20,
    alignSelf: 'center',
  },
  filterButtonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
