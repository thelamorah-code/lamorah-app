import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Dimensions,
} from 'react-native';

const { width, height } = Dimensions.get('window');

interface TutorialOverlayProps {
  onDismiss: () => void;
}

export const TutorialOverlay: React.FC<TutorialOverlayProps> = ({ onDismiss }) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: false,
    }).start();

    const timer = setTimeout(() => {
      handleDismiss();
    }, 4000);

    return () => clearTimeout(timer);
  }, []);

  const handleDismiss = () => {
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 300,
      useNativeDriver: false,
    }).start(() => {
      onDismiss();
    });
  };

  return (
    <Animated.View style={[styles.overlay, { opacity: fadeAnim }]}>
      <TouchableOpacity
        style={styles.overlayTouchable}
        activeOpacity={1}
        onPress={handleDismiss}
      >
        <View style={styles.content}>
          <Text style={styles.instructionText}>
            Save designs by swiping right.
          </Text>
          <Text style={styles.instructionText}>
            Swipe left to skip styles.
          </Text>
          <Text style={styles.instructionText}>
            Tap the eye icon to view details.
          </Text>

          <TouchableOpacity style={styles.gotItButton} onPress={handleDismiss}>
            <Text style={styles.gotItText}>Got it</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  overlayTouchable: {
    flex: 1,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    alignItems: 'center',
    paddingHorizontal: 40,
    gap: 24,
  },
  instructionText: {
    fontSize: 18,
    color: '#FFF',
    fontWeight: '300',
    textAlign: 'center',
    letterSpacing: 0.5,
    lineHeight: 28,
  },
  gotItButton: {
    marginTop: 30,
    paddingVertical: 14,
    paddingHorizontal: 40,
    borderWidth: 1,
    borderColor: '#FFD700',
    borderRadius: 30,
  },
  gotItText: {
    color: '#FFD700',
    fontSize: 16,
    fontWeight: '400',
    letterSpacing: 2,
  },
});
