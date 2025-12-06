import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  Image,
} from 'react-native';
import { AbayaCategory } from '../types';

interface ExploreCollectionsScreenProps {
  navigation: any;
}

const COLLECTIONS: Array<{
  category: AbayaCategory;
  title: string;
  subtitle: string;
  image: string;
}> = [
  {
    category: 'Everyday',
    title: 'Everyday',
    subtitle: 'Timeless daily styles',
    image: 'https://images.unsplash.com/photo-1583846112693-1b4c70e5e7ad?w=600',
  },
  {
    category: 'Occasion',
    title: 'Occasion',
    subtitle: 'Styles for your special moments',
    image: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=600',
  },
  {
    category: 'Travel',
    title: 'Travel',
    subtitle: 'Comfort meets elegance',
    image: 'https://images.unsplash.com/photo-1467043237213-65f2da53396f?w=600',
  },
  {
    category: 'Couture',
    title: 'Couture',
    subtitle: 'Exclusive handcrafted designs',
    image: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?w=600',
  },
];

export const ExploreCollectionsScreen: React.FC<ExploreCollectionsScreenProps> = ({
  navigation,
}) => {
  const handleCategorySelect = (category: AbayaCategory) => {
    navigation.navigate('CategorySwipe', { category });
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <View style={styles.headerTextContainer}>
          <Text style={styles.logo}>THE LAMORAH</Text>
          <Text style={styles.title}>Explore Collections</Text>
        </View>
        <View style={styles.placeholder} />
      </View>

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {COLLECTIONS.map((collection) => (
          <TouchableOpacity
            key={collection.category}
            style={styles.collectionCard}
            onPress={() => handleCategorySelect(collection.category)}
            activeOpacity={0.8}
          >
            <Image
              source={{ uri: collection.image }}
              style={styles.cardImage}
              resizeMode="cover"
            />
            <View style={styles.cardOverlay} />
            <View style={styles.cardContent}>
              <Text style={styles.cardTitle}>{collection.title}</Text>
              <Text style={styles.cardSubtitle}>{collection.subtitle}</Text>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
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
    paddingTop: 10,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#1a1a1a',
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
  headerTextContainer: {
    alignItems: 'center',
    flex: 1,
  },
  logo: {
    fontSize: 14,
    fontWeight: '300',
    color: '#FFD700',
    letterSpacing: 4,
  },
  title: {
    fontSize: 18,
    fontWeight: '300',
    color: '#FFF',
    marginTop: 4,
  },
  placeholder: {
    width: 44,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    gap: 20,
  },
  collectionCard: {
    height: 200,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#333',
  },
  cardImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  cardOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  cardContent: {
    flex: 1,
    justifyContent: 'flex-end',
    padding: 24,
  },
  cardTitle: {
    fontSize: 28,
    fontWeight: '300',
    color: '#FFD700',
    letterSpacing: 2,
    marginBottom: 8,
  },
  cardSubtitle: {
    fontSize: 14,
    color: '#FFF',
    fontWeight: '300',
    letterSpacing: 0.5,
  },
});
