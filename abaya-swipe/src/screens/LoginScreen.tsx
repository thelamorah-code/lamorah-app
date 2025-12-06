import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ActivityIndicator,
  Alert,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { apiService } from '../services/apiService';
import { storageService } from '../services/storageService';

interface LoginScreenProps {
  navigation: any;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ navigation }) => {
  const [loading, setLoading] = useState(false);
  const [showPhoneInput, setShowPhoneInput] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [phoneError, setPhoneError] = useState('');

  const handleFacebookLogin = async () => {
    Alert.alert(
      'Coming Soon',
      'Facebook sign-in will be available soon. Please use your phone number to sign in.',
      [{ text: 'OK' }]
    );
  };

  const validatePhoneNumber = (phone: string): boolean => {
    const cleanPhone = phone.replace(/\s/g, '');
    if (cleanPhone.length < 9) {
      setPhoneError('Please enter a valid phone number');
      return false;
    }
    if (!/^\d+$/.test(cleanPhone)) {
      setPhoneError('Phone number should contain only digits');
      return false;
    }
    setPhoneError('');
    return true;
  };

  const handlePhoneSubmit = async () => {
    if (!validatePhoneNumber(phoneNumber)) {
      return;
    }

    setLoading(true);
    try {
      const cleanPhone = phoneNumber.replace(/\s/g, '');
      const fullPhone = cleanPhone.startsWith('+971') ? cleanPhone : `+971${cleanPhone}`;
      
      let result;
      try {
        result = await apiService.login({
          phone: fullPhone,
        });
      } catch (loginError: any) {
        if (loginError?.response?.status === 401 || loginError?.response?.status === 404) {
          result = await apiService.register({
            phone: fullPhone,
          });
        } else {
          throw loginError;
        }
      }
      
      if (result?.user) {
        await storageService.setUserSettings({
          emirate: result.user.emirate || null,
          hasSeenTutorial: result.user.hasSeenTutorial ?? false,
          hasCompletedOnboarding: result.user.hasCompletedOnboarding ?? false,
          morningNotificationsEnabled: result.user.notificationsEnabled ?? true,
        });
        
        if (result.user.hasCompletedOnboarding) {
          navigation.reset({
            index: 0,
            routes: [{ name: 'Main' }],
          });
        } else {
          navigation.replace('EmirateSelection');
        }
      } else {
        navigation.replace('EmirateSelection');
      }
    } catch (error: any) {
      console.log('Phone login error:', error);
      Alert.alert(
        'Sign In Failed',
        'Unable to sign in with this phone number. Please check the number and try again.',
        [{ text: 'OK' }]
      );
    }
    setLoading(false);
  };

  const handlePhoneButtonPress = () => {
    setShowPhoneInput(true);
  };

  const handleBackToOptions = () => {
    setShowPhoneInput(false);
    setPhoneNumber('');
    setPhoneError('');
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView 
        style={styles.content}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.header}>
          <Text style={styles.welcomeText}>Welcome to</Text>
          <Text style={styles.logo}>THE LAMORAH</Text>
          <Text style={styles.subtitle}>Sign in to meet your next abaya.</Text>
        </View>

        <View style={styles.buttonsContainer}>
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#FFD700" />
              <Text style={styles.loadingText}>Signing in...</Text>
            </View>
          ) : showPhoneInput ? (
            <View style={styles.phoneInputContainer}>
              <Text style={styles.phoneInputLabel}>Enter your UAE phone number</Text>
              <View style={styles.phoneInputRow}>
                <View style={styles.countryCode}>
                  <Text style={styles.countryCodeText}>+971</Text>
                </View>
                <TextInput
                  style={styles.phoneInput}
                  value={phoneNumber}
                  onChangeText={(text) => {
                    setPhoneNumber(text);
                    if (phoneError) setPhoneError('');
                  }}
                  placeholder="50 123 4567"
                  placeholderTextColor="#666"
                  keyboardType="phone-pad"
                  maxLength={12}
                  autoFocus
                />
              </View>
              {phoneError ? (
                <Text style={styles.errorText}>{phoneError}</Text>
              ) : null}
              <TouchableOpacity
                style={styles.submitButton}
                onPress={handlePhoneSubmit}
                activeOpacity={0.8}
              >
                <Text style={styles.submitButtonText}>Continue</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.backButton}
                onPress={handleBackToOptions}
                activeOpacity={0.8}
              >
                <Text style={styles.backButtonText}>Back to sign in options</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <TouchableOpacity
                style={styles.facebookButton}
                onPress={handleFacebookLogin}
                activeOpacity={0.8}
              >
                <Text style={styles.facebookIcon}>f</Text>
                <Text style={styles.facebookButtonText}>Continue with Facebook</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.phoneButton}
                onPress={handlePhoneButtonPress}
                activeOpacity={0.8}
              >
                <Text style={styles.phoneIcon}>📱</Text>
                <Text style={styles.phoneButtonText}>Continue with Phone Number</Text>
              </TouchableOpacity>
            </>
          )}
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            By continuing, you agree to our{' '}
          </Text>
          <View style={styles.linksRow}>
            <TouchableOpacity onPress={() => navigation.navigate('Terms')}>
              <Text style={styles.link}>Terms & Conditions</Text>
            </TouchableOpacity>
            <Text style={styles.footerText}> and </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Privacy')}>
              <Text style={styles.link}>Privacy Policy</Text>
            </TouchableOpacity>
          </View>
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
  content: {
    flex: 1,
    paddingHorizontal: 30,
    justifyContent: 'space-between',
    paddingVertical: 60,
  },
  header: {
    alignItems: 'center',
    marginTop: 80,
  },
  welcomeText: {
    fontSize: 18,
    color: '#999',
    fontWeight: '300',
    letterSpacing: 1,
    marginBottom: 8,
  },
  logo: {
    fontSize: 36,
    fontWeight: '300',
    color: '#FFD700',
    letterSpacing: 6,
    marginBottom: 20,
  },
  subtitle: {
    fontSize: 16,
    color: '#FFF',
    fontWeight: '300',
    textAlign: 'center',
    letterSpacing: 0.5,
  },
  buttonsContainer: {
    gap: 16,
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    color: '#999',
    fontSize: 14,
    fontWeight: '300',
    marginTop: 12,
    letterSpacing: 1,
  },
  facebookButton: {
    backgroundColor: '#1877F2',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 12,
  },
  facebookIcon: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFF',
  },
  facebookButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
  phoneButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#FFD700',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 12,
  },
  phoneIcon: {
    fontSize: 20,
  },
  phoneButtonText: {
    color: '#FFD700',
    fontSize: 16,
    fontWeight: '600',
  },
  footer: {
    alignItems: 'center',
  },
  footerText: {
    color: '#666',
    fontSize: 13,
  },
  linksRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  link: {
    color: '#FFD700',
    fontSize: 13,
    textDecorationLine: 'underline',
  },
  phoneInputContainer: {
    gap: 16,
  },
  phoneInputLabel: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '300',
    textAlign: 'center',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  phoneInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  countryCode: {
    backgroundColor: '#1a1a1a',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#333',
  },
  countryCodeText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '500',
  },
  phoneInput: {
    flex: 1,
    backgroundColor: '#1a1a1a',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#333',
    color: '#FFF',
    fontSize: 16,
  },
  errorText: {
    color: '#FF6B6B',
    fontSize: 14,
    textAlign: 'center',
    marginTop: -8,
  },
  submitButton: {
    backgroundColor: '#FFD700',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  submitButtonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '600',
  },
  backButton: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  backButtonText: {
    color: '#999',
    fontSize: 14,
    fontWeight: '300',
  },
});
