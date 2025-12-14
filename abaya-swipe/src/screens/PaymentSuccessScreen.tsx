import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { apiService } from '../services/apiService';
import { storageService } from '../services/storageService';

interface PaymentSuccessScreenProps {
  navigation: any;
  route: any;
}

export const PaymentSuccessScreen: React.FC<PaymentSuccessScreenProps> = ({
  navigation,
  route,
}) => {
  const [verifying, setVerifying] = useState(true);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [orderId, setOrderId] = useState<string | null>(null);

  useEffect(() => {
    verifyPayment();
  }, []);

  const verifyPayment = async () => {
    try {
      let orderIdParam = route.params?.orderId;
      
      if (!orderIdParam) {
        orderIdParam = await storageService.getPendingOrderId();
      }
      
      if (!orderIdParam) {
        setError('Order information not found');
        setVerifying(false);
        return;
      }

      setOrderId(orderIdParam);

      const api = apiService.getAxiosInstance();
      const response = await api.get(`/checkout/verify-payment/${orderIdParam}`);

      if (response.data.success) {
        setSuccess(true);
        await storageService.clearCart();
        await storageService.clearPendingOrderId();
      } else if (response.data.status === 'failed') {
        setError(response.data.error || 'Payment failed');
        await storageService.clearPendingOrderId();
      } else {
        setSuccess(true);
        await storageService.clearCart();
        await storageService.clearPendingOrderId();
      }
    } catch (err: any) {
      console.error('Verification error:', err);
      setError(err.response?.data?.error || 'Failed to verify payment');
      await storageService.clearPendingOrderId();
    } finally {
      setVerifying(false);
    }
  };

  const handleContinueShopping = () => {
    navigation.reset({
      index: 0,
      routes: [{ name: 'Main' }],
    });
  };

  if (verifying) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.content}>
          <ActivityIndicator size="large" color="#FFD700" />
          <Text style={styles.verifyingText}>Confirming your order...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.content}>
          <Text style={styles.errorIcon}>✕</Text>
          <Text style={styles.errorTitle}>Payment Issue</Text>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.button} onPress={handleContinueShopping}>
            <Text style={styles.buttonText}>Return to Shop</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.successIcon}>✓</Text>
        <Text style={styles.title}>Order Confirmed!</Text>
        <Text style={styles.subtitle}>Thank you for shopping with THE LAMORAH</Text>
        
        {orderId && (
          <View style={styles.orderInfo}>
            <Text style={styles.orderLabel}>Order ID</Text>
            <Text style={styles.orderId}>{orderId.slice(0, 8).toUpperCase()}</Text>
          </View>
        )}

        <Text style={styles.message}>
          We'll send you a confirmation email with your order details and tracking information.
        </Text>

        <TouchableOpacity style={styles.button} onPress={handleContinueShopping}>
          <Text style={styles.buttonText}>Continue Shopping</Text>
        </TouchableOpacity>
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
  verifyingText: {
    marginTop: 20,
    fontSize: 16,
    color: '#999',
    letterSpacing: 0.5,
  },
  successIcon: {
    fontSize: 72,
    color: '#4CAF50',
    marginBottom: 24,
  },
  errorIcon: {
    fontSize: 72,
    color: '#FF5252',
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
  errorTitle: {
    fontSize: 28,
    color: '#FF5252',
    fontWeight: '300',
    letterSpacing: 2,
    marginBottom: 12,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#FFD700',
    marginBottom: 32,
    letterSpacing: 1,
    textAlign: 'center',
  },
  orderInfo: {
    backgroundColor: '#1a1a1a',
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 12,
    marginBottom: 24,
    alignItems: 'center',
  },
  orderLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 6,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  orderId: {
    fontSize: 20,
    color: '#FFD700',
    fontWeight: '500',
    letterSpacing: 2,
  },
  message: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 40,
  },
  errorText: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 40,
  },
  button: {
    backgroundColor: '#FFD700',
    paddingVertical: 16,
    paddingHorizontal: 48,
    borderRadius: 12,
  },
  buttonText: {
    fontSize: 16,
    color: '#000',
    fontWeight: '600',
    letterSpacing: 0.5,
  },
});
