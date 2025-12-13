import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  SafeAreaView,
  ActivityIndicator,
  TouchableOpacity,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import Swiper from "react-native-deck-swiper";
import { SwipeCard } from "../components/SwipeCard";
import { ProfileIcon } from "../components/ProfileIcon";
import { Abaya } from "../types";
import { abayaData } from "../data/abayaData";
import { storageService } from "../services/storageService";
import { apiService, ApiUser } from "../services/apiService";
import { TutorialOverlay } from "../components/TutorialOverlay";
import { AIRecommendationService } from "../services/aiRecommendationService";

const { height } = Dimensions.get("window");

interface SwipeScreenProps {
  navigation: any;
}

export const SwipeScreen: React.FC<SwipeScreenProps> = ({ navigation }) => {
  const [cards, setCards] = useState<Abaya[]>([]);
  const [cardIndex, setCardIndex] = useState(0);
  const [showTutorial, setShowTutorial] = useState(false);
  const [loading, setLoading] = useState(true);
  const [useBackend, setUseBackend] = useState(false);
  const [currentUser, setCurrentUser] = useState<ApiUser | null>(null);
  const [cartCount, setCartCount] = useState(0);

  const swiperRef = useRef<any>(null);

  useEffect(() => {
    loadCards();
    checkTutorial();
    loadUserData();
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadCartCount();
    }, [])
  );

  const loadCartCount = async () => {
    const count = await storageService.getCartCount();
    setCartCount(count);
  };

  const loadUserData = async () => {
    try {
      if (await apiService.isLoggedIn()) {
        const user = await apiService.getCurrentUser();
        setCurrentUser(user);
      }
    } catch {}
  };

  const loadCards = useCallback(async () => {
    setLoading(true);

    try {
      const isLoggedIn = await apiService.isLoggedIn();

      if (isLoggedIn) {
        setUseBackend(true);
        const apiAbayas = await apiService.getPersonalizedFeed({ limit: 20 });

        if (apiAbayas?.length) {
          const transformed = apiAbayas.map(
            apiService.transformApiAbayaToLocal,
          );
          const ordered =
            await AIRecommendationService.getPersonalizedFeedOrder(transformed);
          setCards(ordered);
        } else {
          fallbackLocal();
        }
      } else {
        fallbackLocal();
      }
    } catch {
      fallbackLocal();
    }

    setCardIndex(0);
    setLoading(false);
  }, []);

  const fallbackLocal = async () => {
    const ordered = await AIRecommendationService.getPersonalizedFeedOrder([
      ...abayaData,
    ]);
    setCards(ordered);
  };

  const checkTutorial = async () => {
    if (!(await storageService.getHasSeenTutorial())) {
      setShowTutorial(true);
    }
  };

  const dismissTutorial = async () => {
    setShowTutorial(false);
    await storageService.setHasSeenTutorial(true);
  };

  const handleSwipeRight = async (index: number) => {
    if (showTutorial) await dismissTutorial();

    const abaya = cards[index];
    if (!abaya) return;

    await storageService.updateUserPreferences(abaya, true);
    await storageService.saveSwipeData({
      abayaId: abaya.id,
      liked: true,
      timestamp: Date.now(),
    });
    await storageService.trackInteraction(abaya, "swipe_right");

    if (useBackend) {
      try {
        await apiService.swipeAbaya(abaya.id, "right");
      } catch {}
    }
  };

  const handleSwipeLeft = async (index: number) => {
    if (showTutorial) await dismissTutorial();

    const abaya = cards[index];
    if (!abaya) return;

    await storageService.updateUserPreferences(abaya, false);
    await storageService.saveSwipeData({
      abayaId: abaya.id,
      liked: false,
      timestamp: Date.now(),
    });
    await storageService.trackInteraction(abaya, "swipe_left");
    await storageService.addRejectedAbaya(abaya);

    if (useBackend) {
      try {
        await apiService.swipeAbaya(abaya.id, "left");
      } catch {}
    }
  };

  const handleRefresh = async () => {
    setCardIndex(0);
    await loadCards();
  };

  const handleSkip = () => {
    if (swiperRef.current) {
      swiperRef.current.swipeLeft();
    }
  };

  const handleLike = () => {
    if (swiperRef.current) {
      swiperRef.current.swipeRight();
    }
  };

  const handleSave = async () => {
    navigation.navigate("SavedTab");
  };

  const handleReveal = async () => {
    const current = cards[cardIndex];
    if (!current) return;

    await storageService.trackInteraction(current, "reveal");
    await storageService.startDetailViewTimer(current.id);

    if (useBackend) {
      try {
        await apiService.revealAbaya(current.id);
      } catch {}
    }

    navigation.navigate("Detail", { abaya: current });
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.logo}>THE LAMORAH</Text>
          <Text style={styles.tagline}>Meet Your Abaya.</Text>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity 
            style={styles.headerButton}
            onPress={() => navigation.navigate("ExploreCollections")}
          >
            <Text style={styles.headerButtonIcon}>⊞</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.headerButton}
            onPress={handleRefresh}
          >
            <Text style={styles.headerButtonIcon}>↻</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.headerButton}
            onPress={() => navigation.navigate("Cart")}
          >
            <Text style={styles.headerButtonIcon}>🛒</Text>
            {cartCount > 0 && (
              <View style={styles.cartBadge}>
                <Text style={styles.cartBadgeText}>{cartCount > 9 ? '9+' : cartCount}</Text>
              </View>
            )}
          </TouchableOpacity>
          <ProfileIcon
            name={currentUser?.name}
            size={40}
            onPress={() => navigation.navigate("ProfileTab")}
          />
        </View>
      </View>

      <View style={styles.cardContainer}>
        {loading ? (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color="#FFD700" />
          </View>
        ) : (
          <Swiper
            ref={swiperRef}
            cards={cards}
            cardIndex={cardIndex}
            renderCard={(card) => card && (
              <SwipeCard 
                abaya={card} 
                onTap={handleReveal}
              />
            )}
            onSwiped={(i) => setCardIndex(i + 1)}
            onSwipedRight={handleSwipeRight}
            onSwipedLeft={handleSwipeLeft}
            onSwipedAll={loadCards}
            backgroundColor="transparent"
            stackSize={1}
            stackSeparation={0}
            overlayLabels={{}}
            cardVerticalMargin={0}
            cardHorizontalMargin={20}
            containerStyle={styles.swiper}
            cardStyle={styles.swiperCard}
          />
        )}
      </View>

      <View style={styles.actionBar}>
        <TouchableOpacity style={styles.actionButton} onPress={handleSkip}>
          <Text style={styles.actionIcon}>✕</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionButton} onPress={handleLike}>
          <Text style={styles.actionIconGold}>◇</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionButton} onPress={handleSave}>
          <Text style={styles.actionIconGold}>♡</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionButton} onPress={handleReveal}>
          <Text style={styles.actionIcon}>👁</Text>
        </TouchableOpacity>
      </View>

      {showTutorial && <TutorialOverlay onDismiss={dismissTutorial} />}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: "#000" 
  },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 6,
  },

  logo: {
    fontSize: 20,
    color: "#FFD700",
    letterSpacing: 4,
    fontWeight: "300",
  },

  tagline: {
    fontSize: 11,
    color: "#999",
    marginTop: 2,
  },

  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  headerButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#111",
    borderWidth: 1,
    borderColor: "#333",
    justifyContent: "center",
    alignItems: "center",
  },

  headerButtonIcon: {
    fontSize: 18,
    color: "#FFD700",
  },

  cartBadge: {
    position: "absolute",
    top: -4,
    right: -4,
    backgroundColor: "#FFD700",
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 4,
  },

  cartBadgeText: {
    fontSize: 10,
    color: "#000",
    fontWeight: "700",
  },

  cardContainer: {
    flex: 1,
  },

  swiper: {
    flex: 1,
  },

  swiperCard: {
    height: height * 0.82,
  },

  loading: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  actionBar: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 8,
    paddingBottom: 12,
    gap: 16,
  },

  actionButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "#111",
    borderWidth: 1,
    borderColor: "#333",
    justifyContent: "center",
    alignItems: "center",
  },

  actionIcon: {
    fontSize: 22,
    color: "#FFF",
  },

  actionIconGold: {
    fontSize: 24,
    color: "#FFD700",
  },
});
