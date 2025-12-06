import React from 'react';
import { View, Text, Image, StyleSheet, Dimensions } from 'react-native';
import { Abaya } from '../types';

const { width, height } = Dimensions.get('window');

interface AbayaCardProps {
  abaya: Abaya;
}

export const AbayaCard: React.FC<AbayaCardProps> = ({ abaya }) => {
  return (
    <View style={styles.card}>
      <Image
        source={{ uri: abaya.images[0] }}
        style={styles.image}
        resizeMode="cover"
      />
      <View style={styles.gradient}>
        <View style={styles.content}>
          <View style={styles.header}>
            <Text style={styles.name}>{abaya.name}</Text>
            <Text style={styles.price}>${abaya.price}</Text>
          </View>
          <Text style={styles.brand}>{abaya.brand}</Text>
          <View style={styles.details}>
            <View style={styles.tag}>
              <Text style={styles.tagText}>{abaya.fabric}</Text>
            </View>
            <View style={styles.tag}>
              <Text style={styles.tagText}>{abaya.style}</Text>
            </View>
            <View style={styles.tag}>
              <Text style={styles.tagText}>{abaya.color}</Text>
            </View>
          </View>
          <Text style={styles.description} numberOfLines={2}>
            {abaya.description}
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    width: width * 0.9,
    height: height * 0.7,
    borderRadius: 20,
    backgroundColor: '#000',
    overflow: 'hidden',
    elevation: 5,
    shadowColor: '#FFD700',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  gradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '50%',
    backgroundColor: 'linear-gradient(transparent, rgba(0,0,0,0.9))',
    justifyContent: 'flex-end',
    padding: 20,
  },
  content: {
    gap: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  name: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFF',
    flex: 1,
  },
  price: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFD700',
  },
  brand: {
    fontSize: 18,
    color: '#CCC',
    fontStyle: 'italic',
  },
  details: {
    flexDirection: 'row',
    gap: 8,
    marginVertical: 8,
  },
  tag: {
    backgroundColor: 'rgba(255, 215, 0, 0.2)',
    borderWidth: 1,
    borderColor: '#FFD700',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
  },
  tagText: {
    color: '#FFD700',
    fontSize: 12,
    fontWeight: '600',
  },
  description: {
    fontSize: 14,
    color: '#DDD',
    lineHeight: 20,
  },
});
