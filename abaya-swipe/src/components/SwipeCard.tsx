import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  Dimensions,
} from 'react-native';
import { Abaya } from '../types';

const { width, height } = Dimensions.get('window');
const CARD_WIDTH = width - 40;
const CARD_HEIGHT = height * 0.55;

interface SwipeCardProps {
  abaya: Abaya;
}

export const SwipeCard: React.FC<SwipeCardProps> = ({ abaya }) => {
  const hasBadge = abaya.isMostLiked || abaya.isMostSaved || abaya.isMostGifted;

  return (
    <View style={styles.card}>
      {hasBadge && (
        <View style={styles.badgeContainer}>
          {abaya.isMostLiked && (
            <View style={styles.badge}>
              <Text style={styles.badgeIcon}>♥</Text>
              <Text style={styles.badgeText}>Most Liked</Text>
            </View>
          )}
          {abaya.isMostSaved && (
            <View style={styles.badge}>
              <Text style={styles.badgeIcon}>★</Text>
              <Text style={styles.badgeText}>Most Saved</Text>
            </View>
          )}
          {abaya.isMostGifted && (
            <View style={styles.badge}>
              <Text style={styles.badgeIcon}>🎁</Text>
              <Text style={styles.badgeText}>Most Gifted</Text>
            </View>
          )}
        </View>
      )}
      <Image
        source={{ uri: abaya.images[0] }}
        style={styles.image}
        resizeMode="cover"
      />
      <View style={styles.infoContainer}>
        <Text style={styles.name} numberOfLines={1}>
          {abaya.name}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    backgroundColor: '#111',
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#222',
  },
  badgeContainer: {
    position: 'absolute',
    top: 12,
    left: 12,
    zIndex: 10,
    flexDirection: 'row',
    gap: 8,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#FFD700',
  },
  badgeIcon: {
    fontSize: 12,
    marginRight: 4,
    color: '#FFD700',
  },
  badgeText: {
    fontSize: 10,
    color: '#FFD700',
    fontWeight: '500',
    letterSpacing: 0.5,
  },
  image: {
    width: '100%',
    height: '85%',
    backgroundColor: '#1a1a1a',
  },
  infoContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    backgroundColor: '#000',
  },
  name: {
    fontSize: 18,
    fontWeight: '300',
    color: '#FFF',
    letterSpacing: 1,
    textAlign: 'center',
  },
});
