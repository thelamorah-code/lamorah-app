import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
} from 'react-native';
import { storageService } from '../services/storageService';

interface PaymentCancelScreenProps {
  navigation: any;
  route: any;
}

export const PaymentCancelScreen: React.FC<PaymentCancelScreenProps> = ({
  navigation,
  route,
}) => {
  const orderId = route.params?.orderId;

  useEffect(() => {
    storageService.clearPendingOrderId();
  }, []);

  const handleReturnToCart = () => {
    navigation.navigate('Cart');
  };

  const handleContinueShopping = () => {
    navigation.reset({
      index: 0,
      routes: [{ name: 'Main' }],
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.icon}>↩</Text>
        <Text style={styles.title}>Payment Cancelled</Text>
        <Text style={styles.subtitle}>Your order was not completed</Text>

        <Text style={styles.message}>
          Don't worry, no charges were made. Your cart items are still saved and ready for checkout when you are.
        </Text>

        <View style={styles.buttonContainer}>
          <TouchableOpacity style={styles.primaryButton} onPress={handleReturnToCart}>
            <Text style={styles.primaryButtonText}>Return to Cart</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.secondaryButton} onPress={handleContinueShopping}>
            <Text style={styles.secondaryButtonText}>Continue Browsing</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  icon: {
    fontSize: 72,
    color: '#FFD700',
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    color: '#FFF',
    fontWeight: '300',
    letterSpacing: 2,
    marginBottom: 12,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#999',
    marginBottom: 32,
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  message: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 40,
  },
  buttonContainer: {
    width: '100%',
    gap: 12,
  },
  primaryButton: {
    backgroundColor: '#FFD700',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  primaryButtonText: {
    fontSize: 16,
    color: '#000',
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#333',
  },
  secondaryButtonText: {
    fontSize: 16,
    color: '#FFF',
    fontWeight: '400',
    letterSpacing: 0.5,
  },
});
