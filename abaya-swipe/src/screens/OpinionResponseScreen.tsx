import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Image,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import axios from 'axios';

const { width } = Dimensions.get('window');
const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'https://4da1ece0-d9e0-43b8-ab74-e16a8c5d561f-00-3j7r6aqb31aqq.picard.replit.dev';

interface OpinionResponseScreenProps {
  route: {
    params: {
      token: string;
    };
  };
}

interface OpinionData {
  id: string;
  requesterName: string;
  message?: string;
  status: string;
  response?: string;
  abaya: {
    id: string;
    name: string;
    brand: string;
    price: number;
    fabric: string;
    category: string;
    description?: string;
    image?: string;
  };
}

type ResponseOption = 'Love it' | 'Not sure' | 'Try something else';

export const OpinionResponseScreen: React.FC<OpinionResponseScreenProps> = ({ route }) => {
  const { token } = route.params;
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [opinionData, setOpinionData] = useState<OpinionData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [selectedResponse, setSelectedResponse] = useState<ResponseOption | null>(null);

  useEffect(() => {
    fetchOpinionData();
  }, []);

  const fetchOpinionData = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/friends/opinion/${token}`);
      setOpinionData(response.data);
      if (response.data.status === 'responded') {
        setSubmitted(true);
        setSelectedResponse(response.data.response);
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load opinion request');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitResponse = async (response: ResponseOption) => {
    setSubmitting(true);
    setSelectedResponse(response);
    try {
      await axios.post(`${API_BASE_URL}/api/friends/opinion/${token}/respond`, { response });
      setSubmitted(true);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to submit response');
      setSelectedResponse(null);
    } finally {
      setSubmitting(false);
    }
  };

  const formatPrice = (price: number) => {
    return `AED ${price.toLocaleString()}`;
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContent}>
          <ActivityIndicator size="large" color="#FFD700" />
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContent}>
          <Text style={styles.errorEmoji}>😔</Text>
          <Text style={styles.errorTitle}>Oops!</Text>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!opinionData) {
    return null;
  }

  if (submitted) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.logo}>THE LAMORAH</Text>
        </View>
        <View style={styles.successContent}>
          <Text style={styles.successEmoji}>✨</Text>
          <Text style={styles.successTitle}>Thanks for sharing!</Text>
          <Text style={styles.successText}>
            Your opinion has been sent to {opinionData.requesterName}.
          </Text>
          <View style={styles.responseBox}>
            <Text style={styles.responseLabel}>Your response:</Text>
            <Text style={styles.responseValue}>{selectedResponse}</Text>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.logo}>THE LAMORAH</Text>
      </View>

      <View style={styles.content}>
        <Text style={styles.requesterText}>
          {opinionData.requesterName} wants your opinion
        </Text>

        {opinionData.message && (
          <View style={styles.messageBox}>
            <Text style={styles.messageText}>"{opinionData.message}"</Text>
          </View>
        )}

        <View style={styles.abayaCard}>
          {opinionData.abaya.image && (
            <Image
              source={{ uri: opinionData.abaya.image }}
              style={styles.abayaImage}
              resizeMode="cover"
            />
          )}
          <View style={styles.abayaInfo}>
            <Text style={styles.abayaName}>{opinionData.abaya.name}</Text>
            <Text style={styles.abayaMaterial}>{opinionData.abaya.fabric}</Text>
            <Text style={styles.abayaPrice}>{formatPrice(opinionData.abaya.price)}</Text>
            <View style={styles.categoryBadge}>
              <Text style={styles.categoryText}>{opinionData.abaya.category}</Text>
            </View>
          </View>
        </View>

        <Text style={styles.questionText}>What do you think?</Text>

        <View style={styles.responseOptions}>
          <TouchableOpacity
            style={[
              styles.responseButton,
              styles.loveButton,
              submitting && styles.disabledButton,
            ]}
            onPress={() => handleSubmitResponse('Love it')}
            disabled={submitting}
          >
            <Text style={styles.responseButtonEmoji}>💕</Text>
            <Text style={[styles.responseButtonText, styles.loveButtonText]}>Love it</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.responseButton,
              styles.unsureButton,
              submitting && styles.disabledButton,
            ]}
            onPress={() => handleSubmitResponse('Not sure')}
            disabled={submitting}
          >
            <Text style={styles.responseButtonEmoji}>🤔</Text>
            <Text style={[styles.responseButtonText, styles.unsureButtonText]}>Not sure</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.responseButton,
              styles.tryElseButton,
              submitting && styles.disabledButton,
            ]}
            onPress={() => handleSubmitResponse('Try something else')}
            disabled={submitting}
          >
            <Text style={styles.responseButtonEmoji}>👀</Text>
            <Text style={[styles.responseButtonText, styles.tryElseButtonText]}>Try something else</Text>
          </TouchableOpacity>
        </View>

        {submitting && (
          <View style={styles.submittingOverlay}>
            <ActivityIndicator size="large" color="#FFD700" />
          </View>
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    paddingVertical: 20,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#1a1a1a',
  },
  logo: {
    fontSize: 18,
    color: '#FFD700',
    fontWeight: '300',
    letterSpacing: 6,
  },
  content: {
    flex: 1,
    padding: 24,
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  loadingText: {
    marginTop: 16,
    color: '#999',
    fontSize: 14,
  },
  errorEmoji: {
    fontSize: 64,
    marginBottom: 16,
  },
  errorTitle: {
    fontSize: 24,
    color: '#FFF',
    fontWeight: '300',
    marginBottom: 8,
  },
  errorText: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
  },
  requesterText: {
    fontSize: 20,
    color: '#FFF',
    fontWeight: '300',
    textAlign: 'center',
    letterSpacing: 1,
    marginBottom: 16,
  },
  messageBox: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  messageText: {
    fontSize: 14,
    color: '#999',
    fontStyle: 'italic',
    textAlign: 'center',
    lineHeight: 20,
  },
  abayaCard: {
    backgroundColor: '#111',
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#222',
  },
  abayaImage: {
    width: '100%',
    height: 300,
    backgroundColor: '#1a1a1a',
  },
  abayaInfo: {
    padding: 16,
  },
  abayaName: {
    fontSize: 18,
    color: '#FFF',
    fontWeight: '300',
    letterSpacing: 1,
    marginBottom: 4,
  },
  abayaMaterial: {
    fontSize: 14,
    color: '#FFD700',
    fontWeight: '300',
    marginBottom: 8,
  },
  abayaPrice: {
    fontSize: 16,
    color: '#FFF',
    fontWeight: '400',
    marginBottom: 12,
  },
  categoryBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#FFD700',
    borderRadius: 16,
  },
  categoryText: {
    fontSize: 11,
    color: '#FFD700',
    letterSpacing: 1,
  },
  questionText: {
    fontSize: 16,
    color: '#999',
    textAlign: 'center',
    marginBottom: 20,
    letterSpacing: 1,
  },
  responseOptions: {
    gap: 12,
  },
  responseButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 10,
  },
  loveButton: {
    backgroundColor: '#FFD700',
  },
  unsureButton: {
    backgroundColor: '#333',
    borderWidth: 1,
    borderColor: '#444',
  },
  tryElseButton: {
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#333',
  },
  responseButtonEmoji: {
    fontSize: 20,
  },
  responseButtonText: {
    fontSize: 16,
    fontWeight: '500',
    letterSpacing: 0.5,
  },
  loveButtonText: {
    color: '#000',
  },
  unsureButtonText: {
    color: '#FFF',
  },
  tryElseButtonText: {
    color: '#FFF',
  },
  disabledButton: {
    opacity: 0.6,
  },
  submittingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  successContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  successEmoji: {
    fontSize: 72,
    marginBottom: 24,
  },
  successTitle: {
    fontSize: 24,
    color: '#FFD700',
    fontWeight: '300',
    letterSpacing: 1,
    marginBottom: 12,
  },
  successText: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  responseBox: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
  },
  responseLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 8,
  },
  responseValue: {
    fontSize: 18,
    color: '#FFD700',
    fontWeight: '400',
  },
});
