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
  ActivityIndicator,
  Switch,
  Alert,
} from 'react-native';
import { Abaya, CartItemSize } from '../types';
import { storageService } from '../services/storageService';
import { apiService } from '../services/apiService';

type SizeOption = 'XS' | 'S' | 'M' | 'L' | 'XL' | 'custom';

const { width } = Dimensions.get('window');

interface DetailScreenProps {
  navigation: any;
  route: {
    params: {
      abaya: Abaya;
    };
  };
}

type GiftStep = 'form' | 'confirm' | 'success';
type OpinionStep = 'form' | 'success';

export const DetailScreen: React.FC<DetailScreenProps> = ({ navigation, route }) => {
  const { abaya } = route.params;
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isSaved, setIsSaved] = useState(false);
  const [showGiftModal, setShowGiftModal] = useState(false);
  const [showSizeModal, setShowSizeModal] = useState(false);
  const [showOpinionModal, setShowOpinionModal] = useState(false);
  const [showFitGuideModal, setShowFitGuideModal] = useState(false);
  const [showChatModal, setShowChatModal] = useState(false);
  const [giftStep, setGiftStep] = useState<GiftStep>('form');
  const [opinionStep, setOpinionStep] = useState<OpinionStep>('form');
  const [giftLoading, setGiftLoading] = useState(false);
  const [opinionLoading, setOpinionLoading] = useState(false);
  const [addingToCart, setAddingToCart] = useState(false);
  const [giftOrderResult, setGiftOrderResult] = useState<any>(null);
  const [giftDetails, setGiftDetails] = useState({
    recipientName: '',
    recipientPhone: '',
    message: '',
    notifyNow: true,
  });
  const [opinionDetails, setOpinionDetails] = useState({
    friendName: '',
    friendPhone: '',
    message: '',
  });
  const [selectedSize, setSelectedSize] = useState<SizeOption>('M');
  const [customSize, setCustomSize] = useState({
    height: '',
    sleeveLength: '',
    notes: '',
  });
  const [chatMessage, setChatMessage] = useState('');

  useEffect(() => {
    checkSavedStatus();
    trackDetailView();
    
    return () => {
      trackDetailViewEnd();
    };
  }, []);

  const trackDetailView = async () => {
    await storageService.trackInteraction(abaya, 'detail_view');
    await storageService.startDetailViewTimer(abaya.id);
  };

  const trackDetailViewEnd = async () => {
    const result = await storageService.endDetailViewTimer();
    if (result && result.abayaId === abaya.id && result.duration > 0) {
      await storageService.trackInteraction(abaya, 'detail_view', result.duration);
    }
  };

  const checkSavedStatus = async () => {
    const saved = await storageService.isAbayaLiked(abaya.id);
    setIsSaved(saved);
  };

  const handleSaveToggle = async () => {
    if (isSaved) {
      await storageService.removeLikedAbaya(abaya.id);
      await storageService.trackInteraction(abaya, 'unsave');
    } else {
      await storageService.saveLikedAbaya(abaya);
      await storageService.updateUserPreferences(abaya, true);
      await storageService.trackInteraction(abaya, 'save');
    }
    setIsSaved(!isSaved);
  };

  const handleAddToCart = () => {
    storageService.trackInteraction(abaya, 'buy');
    setSelectedSize('M');
    setCustomSize({ height: '', sleeveLength: '', notes: '' });
    setShowSizeModal(true);
  };

  const handleConfirmAddToCart = async () => {
    setAddingToCart(true);
    try {
      const sizeData: CartItemSize = {
        selectedSize: selectedSize,
        ...(selectedSize === 'custom' && {
          customHeight: customSize.height,
          customSleeveLength: customSize.sleeveLength,
          customNotes: customSize.notes,
        }),
      };
      await storageService.addToCart(abaya, sizeData);
      setShowSizeModal(false);
      Alert.alert(
        'Added to Cart',
        `${abaya.name} has been added to your cart. You can view your cart to customize sizes and checkout.`,
        [
          { text: 'Continue Shopping', style: 'cancel' },
          { text: 'View Cart', onPress: () => navigation.navigate('Cart') },
        ]
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to add item to cart. Please try again.');
    } finally {
      setAddingToCart(false);
    }
  };

  const handleCustomerChat = () => {
    setChatMessage('');
    setShowChatModal(true);
  };

  const handleSendChatMessage = () => {
    if (!chatMessage.trim()) {
      Alert.alert('Empty Message', 'Please enter your question or message');
      return;
    }
    Alert.alert(
      'Message Sent',
      'Our customer care team will get back to you shortly via SMS or email. Thank you for reaching out!',
      [{ text: 'OK', onPress: () => setShowChatModal(false) }]
    );
  };

  const handleGift = () => {
    storageService.trackInteraction(abaya, 'gift');
    setGiftStep('form');
    setGiftDetails({
      recipientName: '',
      recipientPhone: '',
      message: '',
      notifyNow: true,
    });
    setGiftOrderResult(null);
    setShowGiftModal(true);
  };

  const handleGiftContinue = () => {
    if (!giftDetails.recipientName.trim()) {
      Alert.alert('Missing Name', 'Please enter the recipient\'s name');
      return;
    }
    if (!giftDetails.recipientPhone.trim()) {
      Alert.alert('Missing Phone', 'Please enter the recipient\'s phone number');
      return;
    }
    setGiftStep('confirm');
  };

  const handleGiftSubmit = async () => {
    setGiftLoading(true);
    try {
      const result = await apiService.createGiftOrder({
        abayaId: abaya.id,
        recipientName: giftDetails.recipientName.trim(),
        recipientPhone: giftDetails.recipientPhone.trim(),
        message: giftDetails.message.trim() || undefined,
        notifyNow: giftDetails.notifyNow,
      });
      setGiftOrderResult(result);
      setGiftStep('success');
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.error || 'Failed to create gift order');
    } finally {
      setGiftLoading(false);
    }
  };

  const closeGiftModal = () => {
    setShowGiftModal(false);
    setGiftStep('form');
    setGiftOrderResult(null);
  };

  const handleAskOpinion = () => {
    storageService.trackInteraction(abaya, 'opinion_request');
    setOpinionStep('form');
    setOpinionDetails({
      friendName: '',
      friendPhone: '',
      message: '',
    });
    setShowOpinionModal(true);
  };

  const handleOpinionSubmit = async () => {
    if (!opinionDetails.friendName.trim()) {
      Alert.alert('Missing Name', 'Please enter your friend\'s name');
      return;
    }
    if (!opinionDetails.friendPhone.trim()) {
      Alert.alert('Missing Phone', 'Please enter your friend\'s phone number');
      return;
    }

    setOpinionLoading(true);
    try {
      await apiService.requestOpinion({
        abayaId: abaya.id,
        friendName: opinionDetails.friendName.trim(),
        friendPhone: opinionDetails.friendPhone.trim(),
        message: opinionDetails.message.trim() || undefined,
      });
      setOpinionStep('success');
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.error || 'Failed to send opinion request');
    } finally {
      setOpinionLoading(false);
    }
  };

  const closeOpinionModal = () => {
    setShowOpinionModal(false);
    setOpinionStep('form');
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
        <TouchableOpacity
          style={styles.cartButton}
          onPress={() => navigation.navigate('Cart')}
        >
          <Text style={styles.cartIcon}>🛒</Text>
        </TouchableOpacity>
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
                resizeMode="contain"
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

            <TouchableOpacity
              style={styles.fitGuideLink}
              onPress={() => setShowFitGuideModal(true)}
            >
              <Text style={styles.fitGuideLinkText}>
                Your Fit, Explained →
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      <View style={styles.actionsContainer}>
        <TouchableOpacity style={styles.actionBtnWithLabel} onPress={handleCustomerChat}>
          <View style={styles.actionBtn}>
            <Text style={styles.actionBtnIcon}>🎧</Text>
          </View>
          <Text style={styles.actionBtnLabel}>Chat</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionBtnWithLabel} onPress={handleAskOpinion}>
          <View style={styles.actionBtn}>
            <Text style={styles.actionBtnIcon}>💬</Text>
          </View>
          <Text style={styles.actionBtnLabel}>Ask Friend</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.buyButton} onPress={handleAddToCart}>
          <Text style={styles.buyButtonText}>Add to Cart</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionBtnWithLabel} onPress={handleGift}>
          <View style={styles.actionBtn}>
            <Text style={styles.actionBtnIcon}>🎁</Text>
          </View>
          <Text style={styles.actionBtnLabel}>Gift</Text>
        </TouchableOpacity>
      </View>

      <Modal
        visible={showGiftModal}
        animationType="slide"
        transparent={true}
        onRequestClose={closeGiftModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {giftStep === 'form' && 'Gift This Abaya'}
                {giftStep === 'confirm' && 'Confirm Gift'}
                {giftStep === 'success' && 'Gift Sent!'}
              </Text>
              <TouchableOpacity onPress={closeGiftModal}>
                <Text style={styles.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>

            {giftStep === 'form' && (
              <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.giftAbayaPreview}>
                  <Image
                    source={{ uri: abaya.images[0] }}
                    style={styles.giftAbayaImage}
                    resizeMode="contain"
                  />
                  <View style={styles.giftAbayaInfo}>
                    <Text style={styles.giftAbayaName}>{abaya.name}</Text>
                    <Text style={styles.giftAbayaPrice}>{formatPrice(abaya.price)}</Text>
                  </View>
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
                  <Text style={styles.inputLabel}>Recipient Phone (UAE)</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="+971 50 123 4567"
                    placeholderTextColor="#666"
                    keyboardType="phone-pad"
                    value={giftDetails.recipientPhone}
                    onChangeText={(text) =>
                      setGiftDetails({ ...giftDetails, recipientPhone: text })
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

                <View style={styles.toggleRow}>
                  <View style={styles.toggleInfo}>
                    <Text style={styles.toggleLabel}>Send SMS Now</Text>
                    <Text style={styles.toggleHint}>Recipient will receive sizing form link</Text>
                  </View>
                  <Switch
                    value={giftDetails.notifyNow}
                    onValueChange={(value) =>
                      setGiftDetails({ ...giftDetails, notifyNow: value })
                    }
                    trackColor={{ false: '#333', true: '#FFD700' }}
                    thumbColor={giftDetails.notifyNow ? '#FFF' : '#999'}
                  />
                </View>

                <TouchableOpacity
                  style={styles.modalButton}
                  onPress={handleGiftContinue}
                >
                  <Text style={styles.modalButtonText}>Continue</Text>
                </TouchableOpacity>
              </ScrollView>
            )}

            {giftStep === 'confirm' && (
              <>
                <View style={styles.confirmSection}>
                  <Text style={styles.confirmLabel}>Sending to:</Text>
                  <Text style={styles.confirmValue}>{giftDetails.recipientName}</Text>
                  <Text style={styles.confirmPhone}>{giftDetails.recipientPhone}</Text>
                </View>

                <View style={styles.confirmSection}>
                  <Text style={styles.confirmLabel}>Item:</Text>
                  <Text style={styles.confirmValue}>{abaya.name}</Text>
                  <Text style={styles.confirmPrice}>{formatPrice(abaya.price)}</Text>
                </View>

                {giftDetails.message ? (
                  <View style={styles.confirmSection}>
                    <Text style={styles.confirmLabel}>Your Message:</Text>
                    <Text style={styles.confirmMessage}>"{giftDetails.message}"</Text>
                  </View>
                ) : null}

                <View style={styles.infoBox}>
                  <Text style={styles.infoIcon}>📱</Text>
                  <Text style={styles.infoText}>
                    {giftDetails.notifyNow
                      ? 'An SMS will be sent with a link to submit measurements. No account required.'
                      : 'You can send the sizing link later from your gift orders.'}
                  </Text>
                </View>

                <View style={styles.confirmButtons}>
                  <TouchableOpacity
                    style={styles.backButton}
                    onPress={() => setGiftStep('form')}
                  >
                    <Text style={styles.backButtonText}>Back</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.modalButton, styles.confirmBtn, giftLoading && styles.disabledButton]}
                    onPress={handleGiftSubmit}
                    disabled={giftLoading}
                  >
                    {giftLoading ? (
                      <ActivityIndicator color="#000" />
                    ) : (
                      <Text style={styles.modalButtonText}>Send Gift</Text>
                    )}
                  </TouchableOpacity>
                </View>
              </>
            )}

            {giftStep === 'success' && (
              <>
                <View style={styles.successIcon}>
                  <Text style={styles.successEmoji}>🎁</Text>
                </View>

                <Text style={styles.successTitle}>Gift Order Created!</Text>
                <Text style={styles.successText}>
                  {giftDetails.notifyNow
                    ? `${giftDetails.recipientName} will receive an SMS with a link to submit their measurements.`
                    : `Your gift order has been created. Send the sizing link to ${giftDetails.recipientName} when you're ready.`}
                </Text>

                <View style={styles.orderInfo}>
                  <Text style={styles.orderLabel}>Order ID:</Text>
                  <Text style={styles.orderValue}>{giftOrderResult?.order?.id?.slice(0, 8)}...</Text>
                </View>

                <TouchableOpacity
                  style={styles.modalButton}
                  onPress={closeGiftModal}
                >
                  <Text style={styles.modalButtonText}>Done</Text>
                </TouchableOpacity>
              </>
            )}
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
              <Text style={styles.modalTitle}>Select Your Size</Text>
              <TouchableOpacity onPress={() => setShowSizeModal(false)}>
                <Text style={styles.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.giftAbayaPreview}>
                <Image
                  source={{ uri: abaya.images[0] }}
                  style={styles.giftAbayaImage}
                  resizeMode="contain"
                />
                <View style={styles.giftAbayaInfo}>
                  <Text style={styles.giftAbayaName}>{abaya.name}</Text>
                  <Text style={styles.giftAbayaPrice}>{formatPrice(abaya.price)}</Text>
                </View>
              </View>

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

              <TouchableOpacity
                style={[styles.modalButton, addingToCart && styles.disabledButton]}
                onPress={handleConfirmAddToCart}
                disabled={addingToCart}
              >
                {addingToCart ? (
                  <ActivityIndicator color="#000" />
                ) : (
                  <Text style={styles.modalButtonText}>Add to Cart</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal
        visible={showChatModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowChatModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Customer Care</Text>
              <TouchableOpacity onPress={() => setShowChatModal(false)}>
                <Text style={styles.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.giftAbayaPreview}>
              <Image
                source={{ uri: abaya.images[0] }}
                style={styles.giftAbayaImage}
                resizeMode="contain"
              />
              <View style={styles.giftAbayaInfo}>
                <Text style={styles.giftAbayaName}>{abaya.name}</Text>
                <Text style={styles.giftAbayaPrice}>{formatPrice(abaya.price)}</Text>
              </View>
            </View>

            <Text style={styles.opinionHint}>
              Have a question about this abaya? Our team is here to help!
            </Text>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Your Question</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Ask about fabric, sizing, delivery, or anything else..."
                placeholderTextColor="#666"
                multiline
                numberOfLines={4}
                value={chatMessage}
                onChangeText={setChatMessage}
              />
            </View>

            <View style={styles.chatInfoBox}>
              <Text style={styles.chatInfoIcon}>📞</Text>
              <Text style={styles.chatInfoText}>
                We typically respond within 2 hours via SMS or email
              </Text>
            </View>

            <TouchableOpacity
              style={styles.modalButton}
              onPress={handleSendChatMessage}
            >
              <Text style={styles.modalButtonText}>Send Message</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal
        visible={showOpinionModal}
        animationType="slide"
        transparent={true}
        onRequestClose={closeOpinionModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {opinionStep === 'form' ? 'Ask Her Opinion' : 'Request Sent!'}
              </Text>
              <TouchableOpacity onPress={closeOpinionModal}>
                <Text style={styles.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>

            {opinionStep === 'form' && (
              <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.giftAbayaPreview}>
                  <Image
                    source={{ uri: abaya.images[0] }}
                    style={styles.giftAbayaImage}
                    resizeMode="contain"
                  />
                  <View style={styles.giftAbayaInfo}>
                    <Text style={styles.giftAbayaName}>{abaya.name}</Text>
                    <Text style={styles.giftAbayaPrice}>{formatPrice(abaya.price)}</Text>
                  </View>
                </View>

                <Text style={styles.opinionHint}>
                  Share this abaya with a friend and get their honest opinion
                </Text>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Friend's Name</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Enter name"
                    placeholderTextColor="#666"
                    value={opinionDetails.friendName}
                    onChangeText={(text) =>
                      setOpinionDetails({ ...opinionDetails, friendName: text })
                    }
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Friend's Phone (UAE)</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="+971 50 123 4567"
                    placeholderTextColor="#666"
                    keyboardType="phone-pad"
                    value={opinionDetails.friendPhone}
                    onChangeText={(text) =>
                      setOpinionDetails({ ...opinionDetails, friendPhone: text })
                    }
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Your Message (Optional)</Text>
                  <TextInput
                    style={[styles.input, styles.textArea]}
                    placeholder="What do you think of this one?"
                    placeholderTextColor="#666"
                    multiline
                    numberOfLines={2}
                    value={opinionDetails.message}
                    onChangeText={(text) =>
                      setOpinionDetails({ ...opinionDetails, message: text })
                    }
                  />
                </View>

                <View style={styles.opinionResponseInfo}>
                  <Text style={styles.opinionResponseTitle}>She can respond with:</Text>
                  <View style={styles.opinionOptionsPreview}>
                    <View style={styles.opinionOption}>
                      <Text style={styles.opinionOptionText}>Love it</Text>
                    </View>
                    <View style={styles.opinionOption}>
                      <Text style={styles.opinionOptionText}>Not sure</Text>
                    </View>
                    <View style={styles.opinionOption}>
                      <Text style={styles.opinionOptionText}>Try something else</Text>
                    </View>
                  </View>
                </View>

                <TouchableOpacity
                  style={[styles.modalButton, opinionLoading && styles.disabledButton]}
                  onPress={handleOpinionSubmit}
                  disabled={opinionLoading}
                >
                  {opinionLoading ? (
                    <ActivityIndicator color="#000" />
                  ) : (
                    <Text style={styles.modalButtonText}>Send Request</Text>
                  )}
                </TouchableOpacity>
              </ScrollView>
            )}

            {opinionStep === 'success' && (
              <>
                <View style={styles.successIcon}>
                  <Text style={styles.successEmoji}>💬</Text>
                </View>

                <Text style={styles.successTitle}>Opinion Request Sent!</Text>
                <Text style={styles.successText}>
                  {opinionDetails.friendName} will receive an SMS with a link to share their opinion on this abaya.
                </Text>

                <View style={styles.infoBox}>
                  <Text style={styles.infoIcon}>📱</Text>
                  <Text style={styles.infoText}>
                    You'll be notified when they respond with their opinion.
                  </Text>
                </View>

                <TouchableOpacity
                  style={styles.modalButton}
                  onPress={closeOpinionModal}
                >
                  <Text style={styles.modalButtonText}>Done</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>

      <Modal
        visible={showFitGuideModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowFitGuideModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.fitGuideModalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Your Fit, Explained</Text>
              <TouchableOpacity onPress={() => setShowFitGuideModal(false)}>
                <Text style={styles.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView 
              style={styles.fitGuideScroll}
              showsVerticalScrollIndicator={false}
            >
              <Text style={styles.fitGuideIntro}>
                Finding your perfect abaya fit is simple. Here's how we measure to ensure elegance and comfort.
              </Text>

              <View style={styles.measurementItem}>
                <View style={styles.measurementNumber}>
                  <Text style={styles.measurementNumberText}>1</Text>
                </View>
                <View style={styles.measurementContent}>
                  <Text style={styles.measurementTitle}>Total Length</Text>
                  <Text style={styles.measurementDesc}>
                    Measure from the top of your shoulder down to where you want the abaya to fall (usually at the ankle or just above the floor).
                  </Text>
                </View>
              </View>

              <View style={styles.measurementItem}>
                <View style={styles.measurementNumber}>
                  <Text style={styles.measurementNumberText}>2</Text>
                </View>
                <View style={styles.measurementContent}>
                  <Text style={styles.measurementTitle}>Shoulder Width</Text>
                  <Text style={styles.measurementDesc}>
                    Measure across your back from one shoulder point to the other, where the sleeve seam would sit.
                  </Text>
                </View>
              </View>

              <View style={styles.measurementItem}>
                <View style={styles.measurementNumber}>
                  <Text style={styles.measurementNumberText}>3</Text>
                </View>
                <View style={styles.measurementContent}>
                  <Text style={styles.measurementTitle}>Sleeve Length</Text>
                  <Text style={styles.measurementDesc}>
                    From your shoulder point, measure down your arm to where you want the sleeve to end (typically at the wrist or slightly past).
                  </Text>
                </View>
              </View>

              <View style={styles.measurementItem}>
                <View style={styles.measurementNumber}>
                  <Text style={styles.measurementNumberText}>4</Text>
                </View>
                <View style={styles.measurementContent}>
                  <Text style={styles.measurementTitle}>Chest/Bust</Text>
                  <Text style={styles.measurementDesc}>
                    Wrap the measuring tape around the fullest part of your chest, keeping it level across your back.
                  </Text>
                </View>
              </View>

              <View style={styles.fitGuideTip}>
                <Text style={styles.fitGuideTipIcon}>💡</Text>
                <Text style={styles.fitGuideTipText}>
                  For the most accurate measurements, have someone help you or measure a well-fitting abaya you already own.
                </Text>
              </View>

              <View style={styles.sizeChartSection}>
                <Text style={styles.sizeChartTitle}>Standard Size Guide</Text>
                <View style={styles.sizeChartRow}>
                  <Text style={styles.sizeChartHeader}>Size</Text>
                  <Text style={styles.sizeChartHeader}>Length</Text>
                  <Text style={styles.sizeChartHeader}>Chest</Text>
                </View>
                <View style={styles.sizeChartRow}>
                  <Text style={styles.sizeChartCell}>XS</Text>
                  <Text style={styles.sizeChartCell}>135 cm</Text>
                  <Text style={styles.sizeChartCell}>96 cm</Text>
                </View>
                <View style={styles.sizeChartRow}>
                  <Text style={styles.sizeChartCell}>S</Text>
                  <Text style={styles.sizeChartCell}>140 cm</Text>
                  <Text style={styles.sizeChartCell}>100 cm</Text>
                </View>
                <View style={styles.sizeChartRow}>
                  <Text style={styles.sizeChartCell}>M</Text>
                  <Text style={styles.sizeChartCell}>145 cm</Text>
                  <Text style={styles.sizeChartCell}>106 cm</Text>
                </View>
                <View style={styles.sizeChartRow}>
                  <Text style={styles.sizeChartCell}>L</Text>
                  <Text style={styles.sizeChartCell}>150 cm</Text>
                  <Text style={styles.sizeChartCell}>112 cm</Text>
                </View>
                <View style={styles.sizeChartRow}>
                  <Text style={styles.sizeChartCell}>XL</Text>
                  <Text style={styles.sizeChartCell}>155 cm</Text>
                  <Text style={styles.sizeChartCell}>118 cm</Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.fitGuideButton}
                onPress={() => {
                  setShowFitGuideModal(false);
                  setShowSizeModal(true);
                }}
              >
                <Text style={styles.fitGuideButtonText}>Request Custom Size</Text>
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
  cartButton: {
    padding: 8,
  },
  cartIcon: {
    fontSize: 22,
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
  fitGuideLink: {
    marginTop: 12,
  },
  fitGuideLinkText: {
    color: '#999',
    fontSize: 14,
    fontWeight: '300',
  },
  fitGuideModalContent: {
    backgroundColor: '#111',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
    maxHeight: '85%',
  },
  fitGuideScroll: {
    marginTop: 8,
  },
  fitGuideIntro: {
    color: '#999',
    fontSize: 15,
    lineHeight: 24,
    marginBottom: 24,
  },
  measurementItem: {
    flexDirection: 'row',
    marginBottom: 20,
  },
  measurementNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFD700',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
    marginTop: 2,
  },
  measurementNumberText: {
    color: '#000',
    fontSize: 14,
    fontWeight: '600',
  },
  measurementContent: {
    flex: 1,
  },
  measurementTitle: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '400',
    marginBottom: 6,
  },
  measurementDesc: {
    color: '#999',
    fontSize: 14,
    lineHeight: 22,
  },
  fitGuideTip: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 215, 0, 0.1)',
    borderRadius: 12,
    padding: 16,
    marginTop: 8,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.2)',
  },
  fitGuideTipIcon: {
    fontSize: 20,
    marginRight: 12,
  },
  fitGuideTipText: {
    flex: 1,
    color: '#FFD700',
    fontSize: 13,
    lineHeight: 20,
  },
  sizeChartSection: {
    marginBottom: 24,
  },
  sizeChartTitle: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '400',
    marginBottom: 16,
  },
  sizeChartRow: {
    flexDirection: 'row',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  sizeChartHeader: {
    flex: 1,
    color: '#666',
    fontSize: 12,
    fontWeight: '500',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  sizeChartCell: {
    flex: 1,
    color: '#FFF',
    fontSize: 14,
  },
  fitGuideButton: {
    backgroundColor: '#FFD700',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 20,
  },
  fitGuideButtonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '600',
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
    backgroundColor: '#000',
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
  actionBtnWithLabel: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnLabel: {
    fontSize: 10,
    color: '#999',
    marginTop: 4,
    letterSpacing: 0.5,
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
    maxHeight: '90%',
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
  giftAbayaPreview: {
    flexDirection: 'row',
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 12,
    marginBottom: 20,
  },
  giftAbayaImage: {
    width: 60,
    height: 80,
    borderRadius: 8,
    backgroundColor: '#333',
  },
  giftAbayaInfo: {
    flex: 1,
    marginLeft: 12,
    justifyContent: 'center',
  },
  giftAbayaName: {
    fontSize: 15,
    color: '#FFF',
    fontWeight: '400',
    marginBottom: 4,
  },
  giftAbayaPrice: {
    fontSize: 14,
    color: '#FFD700',
    fontWeight: '400',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  toggleInfo: {
    flex: 1,
  },
  toggleLabel: {
    fontSize: 15,
    color: '#FFF',
    fontWeight: '400',
    marginBottom: 4,
  },
  toggleHint: {
    fontSize: 12,
    color: '#666',
  },
  confirmSection: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  confirmLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
    letterSpacing: 0.5,
  },
  confirmValue: {
    fontSize: 16,
    color: '#FFF',
    fontWeight: '400',
  },
  confirmPhone: {
    fontSize: 14,
    color: '#999',
    marginTop: 2,
  },
  confirmPrice: {
    fontSize: 15,
    color: '#FFD700',
    marginTop: 4,
  },
  confirmMessage: {
    fontSize: 14,
    color: '#999',
    fontStyle: 'italic',
    marginTop: 4,
    lineHeight: 20,
  },
  infoBox: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 215, 0, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.3)',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  infoIcon: {
    fontSize: 20,
    marginRight: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: '#999',
    lineHeight: 20,
  },
  confirmButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  confirmBtn: {
    flex: 1,
  },
  disabledButton: {
    opacity: 0.6,
  },
  successIcon: {
    alignItems: 'center',
    marginBottom: 20,
  },
  successEmoji: {
    fontSize: 64,
  },
  successTitle: {
    fontSize: 22,
    color: '#FFD700',
    fontWeight: '400',
    textAlign: 'center',
    marginBottom: 12,
    letterSpacing: 1,
  },
  successText: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
    paddingHorizontal: 20,
  },
  orderInfo: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  orderLabel: {
    fontSize: 14,
    color: '#666',
    marginRight: 8,
  },
  orderValue: {
    fontSize: 14,
    color: '#FFF',
    fontFamily: 'monospace',
  },
  backButtonText: {
    color: '#FFD700',
    fontSize: 16,
    fontWeight: '400',
  },
  opinionHint: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 20,
  },
  opinionResponseInfo: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  opinionResponseTitle: {
    fontSize: 13,
    color: '#999',
    marginBottom: 12,
    textAlign: 'center',
    letterSpacing: 0.5,
  },
  opinionOptionsPreview: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    gap: 8,
  },
  opinionOption: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#FFD700',
    borderRadius: 16,
  },
  opinionOptionText: {
    fontSize: 11,
    color: '#FFD700',
    fontWeight: '400',
  },
  sizeSelectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
    marginTop: 8,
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
  chatInfoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  chatInfoIcon: {
    fontSize: 20,
    marginRight: 12,
  },
  chatInfoText: {
    flex: 1,
    fontSize: 13,
    color: '#999',
    lineHeight: 18,
  },
});
