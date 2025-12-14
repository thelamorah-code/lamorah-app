import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  TextInput,
  Alert,
  ActivityIndicator,
  Platform,
  Linking,
  KeyboardAvoidingView,
} from 'react-native';
import { CartItem } from '../types';
import { storageService } from '../services/storageService';
import { apiService } from '../services/apiService';

interface CheckoutScreenProps {
  navigation: any;
  route: any;
}

interface AddressForm {
  name: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  emirate: string;
  country: string;
  postalCode: string;
}

const EMIRATES = [
  'Dubai',
  'Abu Dhabi',
  'Sharjah',
  'Ajman',
  'Umm Al Quwain',
  'Ras Al Khaimah',
  'Fujairah',
];

export const CheckoutScreen: React.FC<CheckoutScreenProps> = ({ navigation, route }) => {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [sameAsBilling, setSameAsBilling] = useState(true);
  const [showEmirateDropdown, setShowEmirateDropdown] = useState(false);
  const [showBillingEmirateDropdown, setShowBillingEmirateDropdown] = useState(false);

  const [shippingAddress, setShippingAddress] = useState<AddressForm>({
    name: '',
    phone: '',
    email: '',
    address: '',
    city: '',
    emirate: '',
    country: 'UAE',
    postalCode: '',
  });

  const [billingAddress, setBillingAddress] = useState<AddressForm>({
    name: '',
    phone: '',
    email: '',
    address: '',
    city: '',
    emirate: '',
    country: 'UAE',
    postalCode: '',
  });

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (!sameAsBilling && billingAddress.name === '') {
      setBillingAddress({ ...shippingAddress });
    }
  }, [sameAsBilling]);

  const loadData = async () => {
    setLoading(true);
    try {
      const items = await storageService.getCart();
      setCartItems(items);

      const user = await apiService.getCurrentUser();
      if (user) {
        setShippingAddress(prev => ({
          ...prev,
          name: user.name || '',
          email: user.email || '',
          emirate: user.emirate || '',
        }));
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getTotal = () => {
    return cartItems.reduce((sum, item) => sum + item.abaya.price, 0);
  };

  const validateForm = () => {
    const required = ['name', 'phone', 'email', 'address', 'city', 'emirate'];
    for (const field of required) {
      if (!shippingAddress[field as keyof AddressForm].trim()) {
        Alert.alert('Missing Information', `Please enter your ${field === 'emirate' ? 'emirate' : field}.`);
        return false;
      }
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(shippingAddress.email)) {
      Alert.alert('Invalid Email', 'Please enter a valid email address.');
      return false;
    }

    if (!sameAsBilling) {
      for (const field of required) {
        if (!billingAddress[field as keyof AddressForm].trim()) {
          Alert.alert('Missing Information', `Please enter billing ${field === 'emirate' ? 'emirate' : field}.`);
          return false;
        }
      }
    }

    return true;
  };

  const handleCheckout = async () => {
    if (!validateForm()) return;

    setCheckoutLoading(true);
    try {
      const cartItemsForApi = cartItems.map(item => ({
        abayaId: item.abaya.id,
        quantity: 1,
        isCustom: item.size.selectedSize === 'custom',
        customSize: item.size.selectedSize === 'custom' 
          ? `Height: ${item.size.customHeight || 'N/A'}, Sleeve: ${item.size.customSleeveLength || 'N/A'}` 
          : item.size.selectedSize,
        customNotes: item.size.customNotes || '',
      }));

      const addressData = {
        shippingAddress: {
          name: shippingAddress.name,
          phone: shippingAddress.phone,
          email: shippingAddress.email,
          address: shippingAddress.address,
          city: shippingAddress.city,
          emirate: shippingAddress.emirate,
          country: shippingAddress.country,
          postalCode: shippingAddress.postalCode,
        },
        billingAddress: sameAsBilling ? undefined : {
          name: billingAddress.name,
          phone: billingAddress.phone,
          email: billingAddress.email,
          address: billingAddress.address,
          city: billingAddress.city,
          emirate: billingAddress.emirate,
          country: billingAddress.country,
          postalCode: billingAddress.postalCode,
        },
      };

      const result = await apiService.createCheckoutPayment({ 
        test: true,
        cartItems: cartItemsForApi,
        ...addressData,
      });

      if (result.redirectUrl) {
        await storageService.setPendingOrderId(result.orderId);

        if (Platform.OS === 'web') {
          window.location.href = result.redirectUrl;
        } else {
          const canOpen = await Linking.canOpenURL(result.redirectUrl);
          if (canOpen) {
            await Linking.openURL(result.redirectUrl);
          } else {
            Alert.alert('Error', 'Unable to open payment page. Please try again.');
          }
        }
      } else {
        Alert.alert('Error', 'Payment link not available. Please try again.');
      }
    } catch (error: any) {
      console.error('Checkout error:', error);
      const message = error.response?.data?.error || 'Failed to initiate checkout. Please try again.';
      Alert.alert('Checkout Error', message);
    } finally {
      setCheckoutLoading(false);
    }
  };

  const renderInput = (
    label: string,
    value: string,
    onChange: (text: string) => void,
    options?: {
      placeholder?: string;
      keyboardType?: 'default' | 'email-address' | 'phone-pad';
      autoCapitalize?: 'none' | 'sentences' | 'words';
    }
  ) => (
    <View style={styles.inputGroup}>
      <Text style={styles.inputLabel}>{label}</Text>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChange}
        placeholder={options?.placeholder || `Enter ${label.toLowerCase()}`}
        placeholderTextColor="#666"
        keyboardType={options?.keyboardType || 'default'}
        autoCapitalize={options?.autoCapitalize || 'sentences'}
      />
    </View>
  );

  const renderEmirateSelector = (
    value: string,
    onChange: (emirate: string) => void,
    showDropdown: boolean,
    setShowDropdown: (show: boolean) => void
  ) => (
    <View style={styles.inputGroup}>
      <Text style={styles.inputLabel}>Emirate *</Text>
      <TouchableOpacity
        style={styles.dropdownButton}
        onPress={() => setShowDropdown(!showDropdown)}
      >
        <Text style={value ? styles.dropdownText : styles.dropdownPlaceholder}>
          {value || 'Select emirate'}
        </Text>
        <Text style={styles.dropdownArrow}>{showDropdown ? '▲' : '▼'}</Text>
      </TouchableOpacity>
      {showDropdown && (
        <View style={styles.dropdownList}>
          {EMIRATES.map((emirate) => (
            <TouchableOpacity
              key={emirate}
              style={[styles.dropdownItem, value === emirate && styles.dropdownItemActive]}
              onPress={() => {
                onChange(emirate);
                setShowDropdown(false);
              }}
            >
              <Text style={[styles.dropdownItemText, value === emirate && styles.dropdownItemTextActive]}>
                {emirate}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#FFD700" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <Text style={styles.backText}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Checkout</Text>
          <View style={styles.placeholder} />
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Shipping Address</Text>

            {renderInput('Full Name *', shippingAddress.name, (text) =>
              setShippingAddress({ ...shippingAddress, name: text })
            , { autoCapitalize: 'words' })}

            {renderInput('Email *', shippingAddress.email, (text) =>
              setShippingAddress({ ...shippingAddress, email: text })
            , { keyboardType: 'email-address', autoCapitalize: 'none' })}

            {renderInput('Phone *', shippingAddress.phone, (text) =>
              setShippingAddress({ ...shippingAddress, phone: text })
            , { keyboardType: 'phone-pad' })}

            {renderInput('Address *', shippingAddress.address, (text) =>
              setShippingAddress({ ...shippingAddress, address: text })
            )}

            {renderInput('City *', shippingAddress.city, (text) =>
              setShippingAddress({ ...shippingAddress, city: text })
            , { autoCapitalize: 'words' })}

            {renderEmirateSelector(
              shippingAddress.emirate,
              (emirate) => setShippingAddress({ ...shippingAddress, emirate }),
              showEmirateDropdown,
              setShowEmirateDropdown
            )}

            {renderInput('Postal Code', shippingAddress.postalCode, (text) =>
              setShippingAddress({ ...shippingAddress, postalCode: text })
            )}
          </View>

          <TouchableOpacity
            style={styles.sameAsShipping}
            onPress={() => setSameAsBilling(!sameAsBilling)}
          >
            <View style={[styles.checkbox, sameAsBilling && styles.checkboxChecked]}>
              {sameAsBilling && <Text style={styles.checkmark}>✓</Text>}
            </View>
            <Text style={styles.sameAsShippingText}>Billing address same as shipping</Text>
          </TouchableOpacity>

          {!sameAsBilling && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Billing Address</Text>

              {renderInput('Full Name *', billingAddress.name, (text) =>
                setBillingAddress({ ...billingAddress, name: text })
              , { autoCapitalize: 'words' })}

              {renderInput('Email *', billingAddress.email, (text) =>
                setBillingAddress({ ...billingAddress, email: text })
              , { keyboardType: 'email-address', autoCapitalize: 'none' })}

              {renderInput('Phone *', billingAddress.phone, (text) =>
                setBillingAddress({ ...billingAddress, phone: text })
              , { keyboardType: 'phone-pad' })}

              {renderInput('Address *', billingAddress.address, (text) =>
                setBillingAddress({ ...billingAddress, address: text })
              )}

              {renderInput('City *', billingAddress.city, (text) =>
                setBillingAddress({ ...billingAddress, city: text })
              , { autoCapitalize: 'words' })}

              {renderEmirateSelector(
                billingAddress.emirate,
                (emirate) => setBillingAddress({ ...billingAddress, emirate }),
                showBillingEmirateDropdown,
                setShowBillingEmirateDropdown
              )}

              {renderInput('Postal Code', billingAddress.postalCode, (text) =>
                setBillingAddress({ ...billingAddress, postalCode: text })
              )}
            </View>
          )}

          <View style={styles.orderSummary}>
            <Text style={styles.sectionTitle}>Order Summary</Text>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Items ({cartItems.length})</Text>
              <Text style={styles.summaryValue}>AED {getTotal().toLocaleString()}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Shipping</Text>
              <Text style={styles.summaryValueFree}>FREE</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.summaryRow}>
              <Text style={styles.totalLabel}>Total</Text>
              <Text style={styles.totalValue}>AED {getTotal().toLocaleString()}</Text>
            </View>
          </View>

          <View style={{ height: 100 }} />
        </ScrollView>

        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.payButton, checkoutLoading && styles.payButtonDisabled]}
            onPress={handleCheckout}
            disabled={checkoutLoading}
          >
            {checkoutLoading ? (
              <ActivityIndicator size="small" color="#000" />
            ) : (
              <Text style={styles.payButtonText}>Pay AED {getTotal().toLocaleString()}</Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1a1a1a',
  },
  backButton: {
    padding: 8,
  },
  backText: {
    fontSize: 24,
    color: '#FFD700',
  },
  headerTitle: {
    fontSize: 18,
    color: '#FFF',
    fontWeight: '400',
    letterSpacing: 1,
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  section: {
    marginTop: 24,
  },
  sectionTitle: {
    fontSize: 16,
    color: '#FFD700',
    fontWeight: '500',
    letterSpacing: 1,
    marginBottom: 16,
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 13,
    color: '#999',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 10,
    padding: 14,
    color: '#FFF',
    fontSize: 16,
  },
  dropdownButton: {
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 10,
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dropdownText: {
    color: '#FFF',
    fontSize: 16,
  },
  dropdownPlaceholder: {
    color: '#666',
    fontSize: 16,
  },
  dropdownArrow: {
    color: '#FFD700',
    fontSize: 12,
  },
  dropdownList: {
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 10,
    marginTop: 4,
    overflow: 'hidden',
  },
  dropdownItem: {
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  dropdownItemActive: {
    backgroundColor: 'rgba(255, 215, 0, 0.1)',
  },
  dropdownItemText: {
    color: '#FFF',
    fontSize: 16,
  },
  dropdownItemTextActive: {
    color: '#FFD700',
  },
  sameAsShipping: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 8,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#333',
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxChecked: {
    backgroundColor: '#FFD700',
    borderColor: '#FFD700',
  },
  checkmark: {
    color: '#000',
    fontSize: 14,
    fontWeight: '600',
  },
  sameAsShippingText: {
    color: '#FFF',
    fontSize: 15,
  },
  orderSummary: {
    marginTop: 24,
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    padding: 20,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#999',
  },
  summaryValue: {
    fontSize: 14,
    color: '#FFF',
  },
  summaryValueFree: {
    fontSize: 14,
    color: '#4CAF50',
    fontWeight: '500',
  },
  divider: {
    height: 1,
    backgroundColor: '#333',
    marginVertical: 12,
  },
  totalLabel: {
    fontSize: 16,
    color: '#FFF',
    fontWeight: '500',
  },
  totalValue: {
    fontSize: 18,
    color: '#FFD700',
    fontWeight: '600',
  },
  footer: {
    padding: 20,
    backgroundColor: '#000',
    borderTopWidth: 1,
    borderTopColor: '#1a1a1a',
  },
  payButton: {
    backgroundColor: '#FFD700',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    minHeight: 52,
    justifyContent: 'center',
  },
  payButtonDisabled: {
    opacity: 0.7,
  },
  payButtonText: {
    fontSize: 16,
    color: '#000',
    fontWeight: '600',
  },
});
