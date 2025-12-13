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
  const [isOfflineMode, setIsOfflineMode] = useState(false);
  const [currentUser, setCurrentUser] = useState<ApiUser | null>(null);

  const swiperRef = useRef<any>(null);

  useEffect(() => {
    loadCards();
    checkTutorial();
    loadUserData();
  }, []);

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
    setIsOfflineMode(false);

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
    setIsOfflineMode(true);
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

  /** SWIPE RIGHT = LIKE (AI SIGNAL ONLY) */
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

  /** SWIPE LEFT = REJECT (AI SIGNAL + TEMPORARY REJECTED POOL) */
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

  /** REFRESH = RESHUFFLE FEED (does NOT undo swipes) */
  const handleRefresh = async () => {
    setCardIndex(0);
    await loadCards();
  };

  /** DELIBERATE SAVE = User intentionally saves current abaya (NO swipe) */
  const handleSave = async () => {
    const current = cards[cardIndex];
    if (!current) return;

    await storageService.saveLikedAbaya(current);
    await storageService.trackInteraction(current, "save");

    if (useBackend) {
      try {
        await apiService.saveAbaya(current.id);
      } catch {}
    }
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
      {/* HEADER */}
      <View style={styles.header}>
        <View>
          <Text style={styles.logo}>THE LAMORAH</Text>
          <Text style={styles.tagline}>Meet Your Abaya.</Text>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity 
            style={styles.refreshButton}
            onPress={handleRefresh}
          >
            <Text style={styles.refreshIcon}>↻</Text>
          </TouchableOpacity>
          <ProfileIcon
            name={currentUser?.name}
            size={40}
            onPress={() => navigation.navigate("ProfileTab")}
          />
        </View>
      </View>

      {isOfflineMode && (
        <View style={styles.offlineBanner}>
          <Text style={styles.offlineText}>
            Showing sample collection • Tap ↻ to retry
          </Text>
        </View>
      )}

      {/* CARD */}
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
                onTap={() => navigation.navigate("Detail", { abaya: card })}
                onSave={handleSave}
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
            containerStyle={styles.swiper}
          />
        )}
      </View>

      {showTutorial && <TutorialOverlay onDismiss={dismissTutorial} />}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000" },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 16,
  },

  logo: {
    fontSize: 22,
    color: "#FFD700",
    letterSpacing: 4,
    fontWeight: "300",
  },

  tagline: {
    fontSize: 12,
    color: "#999",
    marginTop: 4,
  },

  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  refreshButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#111",
    borderWidth: 1,
    borderColor: "#333",
    justifyContent: "center",
    alignItems: "center",
  },

  refreshIcon: {
    fontSize: 20,
    color: "#FFD700",
  },

  offlineBanner: {
    marginHorizontal: 20,
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(255,165,0,0.3)",
    backgroundColor: "rgba(255,165,0,0.15)",
  },

  offlineText: {
    color: "#FFA500",
    fontSize: 12,
    textAlign: "center",
  },

  cardContainer: {
    flex: 1,
    justifyContent: "center",
  },

  swiper: {
    height: height * 0.84,
  },

  loading: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
});
