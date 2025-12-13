import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  Dimensions,
  TouchableOpacity,
} from 'react-native';
import { Abaya } from '../types';

const { width, height } = Dimensions.get('window');
const CARD_WIDTH = width - 40;
const CARD_HEIGHT = height * 0.82;

interface SwipeCardProps {
  abaya: Abaya;
  onTap?: () => void;
}

export const SwipeCard: React.FC<SwipeCardProps> = ({ abaya, onTap }) => {
  const images = abaya.images || [abaya.images?.[0]].filter(Boolean);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  const handleImageTap = () => {
    if (images.length > 1) {
      setCurrentImageIndex((prev) => (prev + 1) % images.length);
    } else if (onTap) {
      onTap();
    }
  };

  const handleDoubleTap = () => {
    if (onTap) {
      onTap();
    }
  };

  return (
    <View style={styles.card}>
      {images.length > 1 && (
        <View style={styles.progressContainer}>
          {images.map((_, index) => (
            <View
              key={index}
              style={[
                styles.progressBar,
                index === currentImageIndex && styles.progressBarActive,
              ]}
            />
          ))}
        </View>
      )}
      
      <TouchableOpacity 
        style={styles.imageContainer}
        onPress={handleImageTap}
        onLongPress={handleDoubleTap}
        activeOpacity={1}
      >
        <Image
          source={{ uri: images[currentImageIndex] }}
          style={styles.image}
          resizeMode="contain"
        />
      </TouchableOpacity>
      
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
  progressContainer: {
    position: 'absolute',
    top: 8,
    left: 12,
    right: 12,
    flexDirection: 'row',
    gap: 4,
    zIndex: 10,
  },
  progressBar: {
    flex: 1,
    height: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 2,
  },
  progressBarActive: {
    backgroundColor: '#FFD700',
  },
  imageContainer: {
    flex: 1,
  },
  image: {
    width: '100%',
    height: '100%',
    backgroundColor: '#1a1a1a',
  },
  infoContainer: {
    paddingHorizontal: 20,
    paddingVertical: 16,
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
