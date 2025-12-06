import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity } from 'react-native';

interface ProfileIconProps {
  name?: string | null;
  imageUrl?: string | null;
  size?: number;
  onPress?: () => void;
}

export const ProfileIcon: React.FC<ProfileIconProps> = ({
  name,
  imageUrl,
  size = 40,
  onPress,
}) => {
  const getInitial = (): string => {
    if (!name || name.trim() === '') {
      return 'L';
    }
    return name.trim().charAt(0).toUpperCase();
  };

  const containerStyle = {
    width: size,
    height: size,
    borderRadius: size / 2,
    borderWidth: 2,
    borderColor: '#D4AF37',
  };

  const textStyle = {
    fontSize: size * 0.45,
  };

  const content = imageUrl ? (
    <Image
      source={{ uri: imageUrl }}
      style={[styles.image, { width: size - 4, height: size - 4, borderRadius: (size - 4) / 2 }]}
    />
  ) : (
    <Text style={[styles.initial, textStyle]}>{getInitial()}</Text>
  );

  if (onPress) {
    return (
      <TouchableOpacity
        style={[styles.container, containerStyle]}
        onPress={onPress}
        activeOpacity={0.7}
      >
        {content}
      </TouchableOpacity>
    );
  }

  return (
    <View style={[styles.container, containerStyle]}>
      {content}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#1a1a1a',
    justifyContent: 'center',
    alignItems: 'center',
  },
  initial: {
    color: '#D4AF37',
    fontWeight: '300',
    fontFamily: 'serif',
    letterSpacing: 1,
  },
  image: {
    backgroundColor: '#1a1a1a',
  },
});
