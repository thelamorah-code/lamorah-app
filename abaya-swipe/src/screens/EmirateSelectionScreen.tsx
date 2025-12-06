import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { storageService } from '../services/storageService';
import { apiService } from '../services/apiService';

interface EmirateSelectionScreenProps {
  navigation: any;
}

const EMIRATES = [
  { id: 'dubai', name: 'Dubai' },
  { id: 'abu-dhabi', name: 'Abu Dhabi' },
  { id: 'sharjah', name: 'Sharjah' },
  { id: 'ajman', name: 'Ajman' },
  { id: 'ras-al-khaimah', name: 'Ras Al Khaimah' },
  { id: 'fujairah', name: 'Fujairah' },
  { id: 'umm-al-quwain', name: 'Umm Al Quwain' },
  { id: 'al-ain', name: 'Al Ain' },
];

export const EmirateSelectionScreen: React.FC<EmirateSelectionScreenProps> = ({
  navigation,
}) => {
  const [selectedEmirate, setSelectedEmirate] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleEmirateSelect = (emirateId: string) => {
    setSelectedEmirate(emirateId);
  };

  const handleContinue = async () => {
    if (selectedEmirate) {
      setLoading(true);
      await storageService.setEmirate(selectedEmirate);
      await storageService.setOnboardingComplete(true);
      
      try {
        const isLoggedIn = await apiService.isLoggedIn();
        if (isLoggedIn) {
          await apiService.updateUserSettings({ 
            emirate: selectedEmirate,
            hasCompletedOnboarding: true 
          });
        }
      } catch (error) {
        console.log('Backend emirate update failed:', error);
      }
      
      setLoading(false);
      navigation.replace('Main');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.title}>Where are you based?</Text>
          <Text style={styles.subtitle}>
            This helps us send the right weather-based abaya suggestions.
          </Text>
        </View>

        <View style={styles.emiratesGrid}>
          {EMIRATES.map((emirate) => (
            <TouchableOpacity
              key={emirate.id}
              style={[
                styles.emirateButton,
                selectedEmirate === emirate.id && styles.emirateButtonSelected,
              ]}
              onPress={() => handleEmirateSelect(emirate.id)}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.emirateText,
                  selectedEmirate === emirate.id && styles.emirateTextSelected,
                ]}
              >
                {emirate.name}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.footer}>
          <Text style={styles.privacyNote}>
            Used only for weather suggestions.{'\n'}
            We do not track your live location.
          </Text>

          <TouchableOpacity
            style={[
              styles.continueButton,
              !selectedEmirate && styles.continueButtonDisabled,
            ]}
            onPress={handleContinue}
            disabled={!selectedEmirate}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.continueButtonText,
                !selectedEmirate && styles.continueButtonTextDisabled,
              ]}
            >
              Continue
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingVertical: 40,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
    marginTop: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: '300',
    color: '#FFD700',
    letterSpacing: 1,
    marginBottom: 16,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#999',
    fontWeight: '300',
    textAlign: 'center',
    lineHeight: 24,
  },
  emiratesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'center',
  },
  emirateButton: {
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 12,
    minWidth: 150,
    alignItems: 'center',
  },
  emirateButtonSelected: {
    borderColor: '#FFD700',
    backgroundColor: 'rgba(255, 215, 0, 0.1)',
  },
  emirateText: {
    fontSize: 16,
    color: '#FFF',
    fontWeight: '400',
  },
  emirateTextSelected: {
    color: '#FFD700',
    fontWeight: '600',
  },
  footer: {
    marginTop: 'auto',
    paddingTop: 40,
    alignItems: 'center',
  },
  privacyNote: {
    fontSize: 13,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  continueButton: {
    backgroundColor: '#FFD700',
    paddingVertical: 16,
    paddingHorizontal: 60,
    borderRadius: 12,
  },
  continueButtonDisabled: {
    backgroundColor: '#333',
  },
  continueButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
  },
  continueButtonTextDisabled: {
    color: '#666',
  },
});
