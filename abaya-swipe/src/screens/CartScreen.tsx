import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Pressable,
  SafeAreaView,
  ScrollView,
  Image,
  Alert,
  ActivityIndicator,
  TextInput,
  Modal,
  Linking,
  Platform,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { CartItem, CartItemSize } from '../types';
import { storageService } from '../services/storageService';
import { apiService } from '../services/apiService';

type SizeOption = 'XS' | 'S' | 'M' | 'L' | 'XL' | 'custom';

interface CartScreenProps {
  navigation: any;
}

export const CartScreen: React.FC<CartScreenProps> = ({ navigation }) => {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingItem, setEditingItem] = useState<CartItem | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedSize, setSelectedSize] = useState<SizeOption>('M');
  const [removingItemId, setRemovingItemId] = useState<string | null>(null);
  const [customSize, setCustomSize] = useState({
    height: '',
    sleeveLength: '',
    notes: '',
  });

  useFocusEffect(
    useCallback(() => {
      loadCart();
    }, [])
  );

  const loadCart = async () => {
    setLoading(true);
    try {
      const items = await storageService.getCart();
      setCartItems(items);
    } catch (error) {
      console.error('Error loading cart:', error);
    } finally {
      setLoading(false);
    }
  };

  const performRemoval = async (itemId: string) => {
    setRemovingItemId(itemId);
    try {
      await storageService.removeFromCart(itemId);
      const updatedCart = cartItems.filter(item => item.id !== itemId);
      setCartItems(updatedCart);
    } catch (error) {
      console.error('Error removing item:', error);
      Alert.alert('Error', 'Failed to remove item. Please try again.');
    } finally {
      setRemovingItemId(null);
    }
  };

  const handleRemoveItem = (item: CartItem) => {
    if (removingItemId) return;
    
    if (Platform.OS === 'web') {
      const confirmed = window.confirm(`Remove ${item.abaya.name} from your cart?`);
      if (confirmed) {
        performRemoval(item.id);
      }
    } else {
      Alert.alert(
        'Remove Item',
        `Remove ${item.abaya.name} from your cart?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Remove',
            style: 'destructive',
            onPress: () => performRemoval(item.id),
          },
        ]
      );
    }
  };

  const handleEditSize = (item: CartItem) => {
    setEditingItem(item);
    setSelectedSize(item.size.selectedSize);
    if (item.size.selectedSize === 'custom') {
      setCustomSize({
        height: item.size.customHeight || '',
        sleeveLength: item.size.customSleeveLength || '',
        notes: item.size.customNotes || '',
      });
    } else {
      setCustomSize({ height: '', sleeveLength: '', notes: '' });
    }
    setShowEditModal(true);
  };

  const handleSaveSize = async () => {
    if (!editingItem) return;

    const sizeData: CartItemSize = {
      selectedSize: selectedSize,
      ...(selectedSize === 'custom' && {
        customHeight: customSize.height,
        customSleeveLength: customSize.sleeveLength,
        customNotes: customSize.notes,
      }),
    };

    await storageService.updateCartItemSize(editingItem.id, sizeData);
    setShowEditModal(false);
    setEditingItem(null);
    loadCart();
  };

  const [checkoutLoading, setCheckoutLoading] = useState(false);

  const handleCheckout = async () => {
    console.log('Checkout button pressed');
    console.log('Cart items count:', cartItems.length);
    
    if (cartItems.length === 0) {
      if (Platform.OS === 'web') {
        window.alert('Add some abayas to your cart first.');
      } else {
        Alert.alert('Empty Cart', 'Add some abayas to your cart first.');
      }
      return;
    }

    try {
      const isLoggedIn = await apiService.isLoggedIn();
      console.log('Is logged in:', isLoggedIn);
      
      if (!isLoggedIn) {
        if (Platform.OS === 'web') {
          const shouldLogin = window.confirm('Please log in to complete your purchase. Click OK to log in.');
          if (shouldLogin) {
            navigation.navigate('Login');
          }
        } else {
          Alert.alert(
            'Login Required',
            'Please log in to complete your purchase.',
            [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Log In',
                onPress: () => navigation.navigate('Login'),
              },
            ]
          );
        }
        return;
      }

      console.log('Navigating to Checkout');
      navigation.navigate('Checkout');
    } catch (error) {
      console.error('Checkout error:', error);
      navigation.navigate('Checkout');
    }
  };

  const initiatePayment = async () => {
    setCheckoutLoading(true);
    try {
      const result = await apiService.createCheckoutPayment({ test: true });
      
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

  const getTotal = () => {
    return cartItems.reduce((sum, item) => sum + item.abaya.price, 0);
  };

  const formatPrice = (price: number) => {
    return `AED ${price.toLocaleString()}`;
  };

  const formatSize = (size: CartItemSize) => {
    if (size.selectedSize === 'custom') {
      return 'Custom';
    }
    return size.selectedSize;
  };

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
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Your Cart</Text>
        <View style={styles.placeholder} />
      </View>

      {cartItems.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>🛒</Text>
          <Text style={styles.emptyTitle}>Your Cart is Empty</Text>
          <Text style={styles.emptyText}>
            Add abayas you love to your cart and check out when you're ready.
          </Text>
          <TouchableOpacity
            style={styles.browseButton}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.browseButtonText}>Browse Abayas</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {cartItems.map((item) => (
              <View key={item.id} style={styles.cartItem}>
                <Image
                  source={{ uri: item.abaya.images[0] }}
                  style={styles.itemImage}
                  resizeMode="cover"
                />
                <View style={styles.itemInfo}>
                  <Text style={styles.itemName}>{item.abaya.name}</Text>
                  <Text style={styles.itemMaterial}>{item.abaya.fabric}</Text>
                  <Text style={styles.itemPrice}>{formatPrice(item.abaya.price)}</Text>
                  <View style={styles.sizeRow}>
                    <Text style={styles.sizeLabel}>Size:</Text>
                    <TouchableOpacity
                      style={styles.sizeEditBtn}
                      onPress={() => handleEditSize(item)}
                    >
                      <Text style={styles.sizeValue}>{formatSize(item.size)}</Text>
                      <Text style={styles.editIcon}>✎</Text>
                    </TouchableOpacity>
                  </View>
                </View>
                <TouchableOpacity
                  style={[styles.removeBtn, removingItemId === item.id && styles.removeBtnDisabled]}
                  onPress={() => handleRemoveItem(item)}
                  disabled={removingItemId === item.id}
                >
                  {removingItemId === item.id ? (
                    <ActivityIndicator size="small" color="#666" />
                  ) : (
                    <Text style={styles.removeBtnText}>✕</Text>
                  )}
                </TouchableOpacity>
              </View>
            ))}

            <View style={styles.summarySection}>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Items ({cartItems.length})</Text>
                <Text style={styles.summaryValue}>{formatPrice(getTotal())}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Delivery</Text>
                <Text style={styles.summaryValueFree}>FREE</Text>
              </View>
              <View style={styles.divider} />
              <View style={styles.summaryRow}>
                <Text style={styles.totalLabel}>Total</Text>
                <Text style={styles.totalValue}>{formatPrice(getTotal())}</Text>
              </View>
            </View>
          </ScrollView>

          <View style={styles.checkoutContainer}>
            <Pressable 
              style={({ pressed }) => [
                styles.checkoutButton, 
                checkoutLoading && styles.checkoutButtonDisabled,
                pressed && { opacity: 0.8 }
              ]} 
              onPress={handleCheckout}
              disabled={checkoutLoading}
            >
              {checkoutLoading ? (
                <ActivityIndicator size="small" color="#000" />
              ) : (
                <Text style={styles.checkoutButtonText}>Checkout</Text>
              )}
            </Pressable>
          </View>
        </>
      )}

      <Modal
        visible={showEditModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowEditModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Size</Text>
              <TouchableOpacity onPress={() => setShowEditModal(false)}>
                <Text style={styles.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {editingItem && (
                <View style={styles.editItemPreview}>
                  <Image
                    source={{ uri: editingItem.abaya.images[0] }}
                    style={styles.editItemImage}
                    resizeMode="contain"
                  />
                  <Text style={styles.editItemName}>{editingItem.abaya.name}</Text>
                </View>
              )}

              <Text style={styles.inputLabel}>Choose Size</Text>
              <View style={styles.sizeSelectionRow}>
                {(['XS', 'S', 'M', 'L', 'XL'] as SizeOption[]).map((size) => (
                  <TouchableOpacity
                    key={size}
                    style={[
                      styles.sizeSelectBtn,
                      selectedSize === size && styles.sizeSelectBtnActive,
                    ]}
                    onPress={() => setSelectedSize(size)}
                  >
                    <Text
                      style={[
                        styles.sizeSelectText,
                        selectedSize === size && styles.sizeSelectTextActive,
                      ]}
                    >
                      {size}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <TouchableOpacity
                style={[
                  styles.customSizeOption,
                  selectedSize === 'custom' && styles.customSizeOptionActive,
                ]}
                onPress={() => setSelectedSize('custom')}
              >
                <Text
                  style={[
                    styles.customSizeOptionText,
                    selectedSize === 'custom' && styles.customSizeOptionTextActive,
                  ]}
                >
                  Need a custom size?
                </Text>
              </TouchableOpacity>

              {selectedSize === 'custom' && (
                <>
                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Height (cm)</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Enter height"
                      placeholderTextColor="#666"
                      keyboardType="numeric"
                      value={customSize.height}
                      onChangeText={(text) =>
                        setCustomSize({ ...customSize, height: text })
                      }
                    />
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Sleeve Length (cm)</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Enter sleeve length"
                      placeholderTextColor="#666"
                      keyboardType="numeric"
                      value={customSize.sleeveLength}
                      onChangeText={(text) =>
                        setCustomSize({ ...customSize, sleeveLength: text })
                      }
                    />
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Additional Notes</Text>
                    <TextInput
                      style={[styles.input, styles.textArea]}
                      placeholder="Any special requirements..."
                      placeholderTextColor="#666"
                      multiline
                      numberOfLines={3}
                      value={customSize.notes}
                      onChangeText={(text) =>
                        setCustomSize({ ...customSize, notes: text })
                      }
                    />
                  </View>
                </>
              )}

              <TouchableOpacity style={styles.saveButton} onPress={handleSaveSize}>
                <Text style={styles.saveButtonText}>Save Changes</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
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
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 22,
    color: '#FFF',
    fontWeight: '400',
    marginBottom: 12,
    letterSpacing: 1,
  },
  emptyText: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 30,
  },
  browseButton: {
    backgroundColor: '#FFD700',
    paddingVertical: 14,
    paddingHorizontal: 40,
    borderRadius: 12,
  },
  browseButtonText: {
    fontSize: 16,
    color: '#000',
    fontWeight: '600',
  },
  cartItem: {
    flexDirection: 'row',
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    marginTop: 16,
    padding: 12,
  },
  itemImage: {
    width: 80,
    height: 100,
    borderRadius: 10,
  },
  itemInfo: {
    flex: 1,
    marginLeft: 14,
    justifyContent: 'center',
  },
  itemName: {
    fontSize: 16,
    color: '#FFF',
    fontWeight: '400',
    marginBottom: 4,
  },
  itemMaterial: {
    fontSize: 12,
    color: '#999',
    marginBottom: 6,
  },
  itemPrice: {
    fontSize: 15,
    color: '#FFD700',
    fontWeight: '500',
    marginBottom: 8,
  },
  sizeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sizeLabel: {
    fontSize: 12,
    color: '#666',
    marginRight: 8,
  },
  sizeEditBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#222',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 6,
    gap: 6,
  },
  sizeValue: {
    fontSize: 12,
    color: '#FFF',
  },
  editIcon: {
    fontSize: 12,
    color: '#FFD700',
  },
  removeBtn: {
    padding: 8,
    alignSelf: 'flex-start',
    minWidth: 34,
    minHeight: 34,
    justifyContent: 'center',
    alignItems: 'center',
  },
  removeBtnDisabled: {
    opacity: 0.5,
  },
  removeBtnText: {
    fontSize: 18,
    color: '#666',
  },
  summarySection: {
    marginTop: 24,
    marginBottom: 24,
    padding: 20,
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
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
  checkoutContainer: {
    padding: 20,
    backgroundColor: '#000',
    borderTopWidth: 1,
    borderTopColor: '#1a1a1a',
  },
  checkoutButton: {
    backgroundColor: '#FFD700',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    minHeight: 52,
    justifyContent: 'center',
  },
  checkoutButtonDisabled: {
    opacity: 0.7,
  },
  checkoutButtonText: {
    fontSize: 16,
    color: '#000',
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#111',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    color: '#FFF',
    fontWeight: '400',
    letterSpacing: 1,
  },
  modalClose: {
    fontSize: 24,
    color: '#666',
  },
  editItemPreview: {
    alignItems: 'center',
    marginBottom: 20,
  },
  editItemImage: {
    width: 80,
    height: 100,
    borderRadius: 10,
    marginBottom: 10,
  },
  editItemName: {
    fontSize: 14,
    color: '#FFF',
    textAlign: 'center',
  },
  inputLabel: {
    fontSize: 14,
    color: '#FFF',
    marginBottom: 8,
  },
  sizeSelectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
    gap: 8,
  },
  sizeSelectBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#333',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
  },
  sizeSelectBtnActive: {
    borderColor: '#FFD700',
    backgroundColor: 'rgba(255, 215, 0, 0.1)',
  },
  sizeSelectText: {
    fontSize: 14,
    color: '#FFF',
    fontWeight: '500',
  },
  sizeSelectTextActive: {
    color: '#FFD700',
  },
  customSizeOption: {
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#333',
    alignItems: 'center',
    marginBottom: 16,
  },
  customSizeOptionActive: {
    borderColor: '#FFD700',
    backgroundColor: 'rgba(255, 215, 0, 0.1)',
  },
  customSizeOptionText: {
    fontSize: 14,
    color: '#999',
  },
  customSizeOptionTextActive: {
    color: '#FFD700',
  },
  inputGroup: {
    marginBottom: 16,
  },
  input: {
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 12,
    padding: 16,
    color: '#FFF',
    fontSize: 16,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  saveButton: {
    backgroundColor: '#FFD700',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  saveButtonText: {
    fontSize: 16,
    color: '#000',
    fontWeight: '600',
  },
});
