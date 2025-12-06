import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  Image,
  TextInput,
  Modal,
  Dimensions,
} from 'react-native';
import { Abaya } from '../types';
import { storageService } from '../services/storageService';

const { width } = Dimensions.get('window');

interface DetailScreenProps {
  navigation: any;
  route: {
    params: {
      abaya: Abaya;
    };
  };
}

export const DetailScreen: React.FC<DetailScreenProps> = ({ navigation, route }) => {
  const { abaya } = route.params;
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isSaved, setIsSaved] = useState(false);
  const [showGiftModal, setShowGiftModal] = useState(false);
  const [showSizeModal, setShowSizeModal] = useState(false);
  const [giftDetails, setGiftDetails] = useState({
    recipientName: '',
    recipientContact: '',
    message: '',
  });
  const [customSize, setCustomSize] = useState({
    height: '',
    sleeveLength: '',
    notes: '',
  });

  useEffect(() => {
    checkSavedStatus();
  }, []);

  const checkSavedStatus = async () => {
    const saved = await storageService.isAbayaLiked(abaya.id);
    setIsSaved(saved);
  };

  const handleSaveToggle = async () => {
    if (isSaved) {
      await storageService.removeLikedAbaya(abaya.id);
    } else {
      await storageService.saveLikedAbaya(abaya);
      await storageService.updateUserPreferences(abaya, true);
    }
    setIsSaved(!isSaved);
  };

  const handleBuyNow = () => {
    setShowSizeModal(true);
  };

  const handleGift = () => {
    setShowGiftModal(true);
  };

  const formatPrice = (price: number) => {
    return `AED ${price.toLocaleString()}`;
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Details</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.imageContainer}>
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(e) => {
              const index = Math.round(e.nativeEvent.contentOffset.x / width);
              setCurrentImageIndex(index);
            }}
          >
            {abaya.images.map((image, index) => (
              <Image
                key={index}
                source={{ uri: image }}
                style={styles.image}
                resizeMode="cover"
              />
            ))}
          </ScrollView>
          <View style={styles.imageIndicators}>
            {abaya.images.map((_, index) => (
              <View
                key={index}
                style={[
                  styles.indicator,
                  index === currentImageIndex && styles.indicatorActive,
                ]}
              />
            ))}
          </View>
        </View>

        <View style={styles.infoSection}>
          <Text style={styles.name}>{abaya.name}</Text>
          <Text style={styles.material}>{abaya.fabric}</Text>
          <Text style={styles.price}>{formatPrice(abaya.price)}</Text>
          
          <View style={styles.categoryBadge}>
            <Text style={styles.categoryText}>{abaya.category}</Text>
          </View>

          <Text style={styles.description}>{abaya.description}</Text>

          <View style={styles.sizesSection}>
            <Text style={styles.sizesTitle}>Available Sizes</Text>
            <View style={styles.sizesRow}>
              {['XS', 'S', 'M', 'L', 'XL'].map((size) => (
                <TouchableOpacity key={size} style={styles.sizeButton}>
                  <Text style={styles.sizeText}>{size}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity
              style={styles.customSizeLink}
              onPress={() => setShowSizeModal(true)}
            >
              <Text style={styles.customSizeLinkText}>
                Need a custom size? →
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      <View style={styles.actionsContainer}>
        <TouchableOpacity
          style={[styles.actionBtn, isSaved && styles.actionBtnSaved]}
          onPress={handleSaveToggle}
        >
          <Text style={[styles.actionBtnIcon, isSaved && styles.actionBtnIconSaved]}>
            {isSaved ? '♥' : '♡'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.buyButton} onPress={handleBuyNow}>
          <Text style={styles.buyButtonText}>Buy Now</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionBtn} onPress={handleGift}>
          <Text style={styles.actionBtnIcon}>🎁</Text>
        </TouchableOpacity>
      </View>

      <Modal
        visible={showGiftModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowGiftModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Gift This Abaya</Text>
              <TouchableOpacity onPress={() => setShowGiftModal(false)}>
                <Text style={styles.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Recipient Name</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter name"
                placeholderTextColor="#666"
                value={giftDetails.recipientName}
                onChangeText={(text) =>
                  setGiftDetails({ ...giftDetails, recipientName: text })
                }
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Phone or Email</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter contact"
                placeholderTextColor="#666"
                value={giftDetails.recipientContact}
                onChangeText={(text) =>
                  setGiftDetails({ ...giftDetails, recipientContact: text })
                }
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Personal Message (Optional)</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Add a personal note..."
                placeholderTextColor="#666"
                multiline
                numberOfLines={3}
                value={giftDetails.message}
                onChangeText={(text) =>
                  setGiftDetails({ ...giftDetails, message: text })
                }
              />
            </View>

            <TouchableOpacity
              style={styles.modalButton}
              onPress={() => setShowGiftModal(false)}
            >
              <Text style={styles.modalButtonText}>Send Gift</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal
        visible={showSizeModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowSizeModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Custom Size</Text>
              <TouchableOpacity onPress={() => setShowSizeModal(false)}>
                <Text style={styles.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>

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

            <TouchableOpacity
              style={styles.modalButton}
              onPress={() => setShowSizeModal(false)}
            >
              <Text style={styles.modalButtonText}>Confirm Order</Text>
            </TouchableOpacity>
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
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backText: {
    fontSize: 28,
    color: '#FFD700',
  },
  headerTitle: {
    fontSize: 16,
    color: '#FFF',
    fontWeight: '300',
    letterSpacing: 2,
  },
  placeholder: {
    width: 44,
  },
  content: {
    flex: 1,
  },
  imageContainer: {
    height: 400,
    position: 'relative',
  },
  image: {
    width: width,
    height: 400,
    backgroundColor: '#1a1a1a',
  },
  imageIndicators: {
    position: 'absolute',
    bottom: 16,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  indicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  indicatorActive: {
    backgroundColor: '#FFD700',
  },
  infoSection: {
    padding: 24,
  },
  name: {
    fontSize: 26,
    fontWeight: '300',
    color: '#FFF',
    letterSpacing: 1,
    marginBottom: 8,
  },
  material: {
    fontSize: 16,
    color: '#FFD700',
    fontWeight: '300',
    letterSpacing: 1,
    marginBottom: 16,
  },
  price: {
    fontSize: 22,
    color: '#FFF',
    fontWeight: '400',
    marginBottom: 16,
  },
  categoryBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#FFD700',
    borderRadius: 20,
    marginBottom: 20,
  },
  categoryText: {
    color: '#FFD700',
    fontSize: 12,
    fontWeight: '400',
    letterSpacing: 1,
  },
  description: {
    fontSize: 15,
    color: '#999',
    lineHeight: 24,
    marginBottom: 24,
  },
  sizesSection: {
    marginTop: 8,
  },
  sizesTitle: {
    fontSize: 14,
    color: '#FFF',
    fontWeight: '400',
    letterSpacing: 1,
    marginBottom: 16,
  },
  sizesRow: {
    flexDirection: 'row',
    gap: 12,
  },
  sizeButton: {
    width: 48,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 8,
  },
  sizeText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '400',
  },
  customSizeLink: {
    marginTop: 16,
  },
  customSizeLinkText: {
    color: '#FFD700',
    fontSize: 14,
    fontWeight: '300',
  },
  actionsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    paddingHorizontal: 24,
    paddingVertical: 20,
    borderTopWidth: 1,
    borderTopColor: '#1a1a1a',
  },
  actionBtn: {
    width: 56,
    height: 56,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 28,
  },
  actionBtnSaved: {
    borderColor: '#FFD700',
    backgroundColor: 'rgba(255, 215, 0, 0.1)',
  },
  actionBtnIcon: {
    fontSize: 24,
  },
  actionBtnIconSaved: {
    color: '#FFD700',
  },
  buyButton: {
    flex: 1,
    backgroundColor: '#FFD700',
    paddingVertical: 18,
    borderRadius: 12,
    alignItems: 'center',
  },
  buyButtonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#111',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 20,
    color: '#FFD700',
    fontWeight: '300',
    letterSpacing: 1,
  },
  modalClose: {
    fontSize: 24,
    color: '#666',
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 13,
    color: '#999',
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  input: {
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: '#FFF',
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
    paddingTop: 14,
  },
  modalButton: {
    backgroundColor: '#FFD700',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  modalButtonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: 1,
  },
});
