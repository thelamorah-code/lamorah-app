import React from 'react';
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
const CARD_HEIGHT = height * 0.76;

interface SwipeCardProps {
  abaya: Abaya;
  onTap?: () => void;
  onSave?: () => void;
}

export const SwipeCard: React.FC<SwipeCardProps> = ({ abaya, onTap, onSave }) => {
  return (
    <View style={styles.card}>
      <TouchableOpacity 
        style={styles.imageContainer}
        onPress={onTap}
        activeOpacity={0.95}
      >
        <Image
          source={{ uri: abaya.images[0] }}
          style={styles.image}
          resizeMode="cover"
        />
      </TouchableOpacity>
      <View style={styles.infoContainer}>
        <Text style={styles.name} numberOfLines={1}>
          {abaya.name}
        </Text>
        {onSave && (
          <TouchableOpacity 
            style={styles.saveButton}
            onPress={onSave}
            activeOpacity={0.7}
          >
            <Text style={styles.saveIcon}>♡</Text>
          </TouchableOpacity>
        )}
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
  imageContainer: {
    flex: 1,
  },
  image: {
    width: '100%',
    height: '100%',
    backgroundColor: '#1a1a1a',
  },
  infoContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#000',
  },
  name: {
    flex: 1,
    fontSize: 18,
    fontWeight: '300',
    color: '#FFF',
    letterSpacing: 1,
  },
  saveButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#333',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
  },
  saveIcon: {
    fontSize: 22,
    color: '#FFD700',
  },
});
