import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
} from 'react-native';

interface LoginScreenProps {
  navigation: any;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ navigation }) => {
  const handleFacebookLogin = () => {
    navigation.replace('EmirateSelection');
  };

  const handlePhoneLogin = () => {
    navigation.replace('EmirateSelection');
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.welcomeText}>Welcome to</Text>
          <Text style={styles.logo}>THE LAMORAH</Text>
          <Text style={styles.subtitle}>Sign in to meet your next abaya.</Text>
        </View>

        <View style={styles.buttonsContainer}>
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
            onPress={handlePhoneLogin}
            activeOpacity={0.8}
          >
            <Text style={styles.phoneIcon}>📱</Text>
            <Text style={styles.phoneButtonText}>Continue with Phone Number</Text>
          </TouchableOpacity>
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
});
