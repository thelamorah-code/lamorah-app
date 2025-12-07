import React, { useState } from "react";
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
  Modal,
  FlatList,
} from "react-native";
import { apiService } from "../services/apiService";
import { storageService } from "../services/storageService";

interface LoginScreenProps {
  navigation: any;
}

interface CountryCode {
  code: string;
  country: string;
  flag: string;
}

const COUNTRY_CODES: CountryCode[] = [
  { code: "+971", country: "UAE", flag: "🇦🇪" },
  { code: "+966", country: "Saudi Arabia", flag: "🇸🇦" },
  { code: "+974", country: "Qatar", flag: "🇶🇦" },
  { code: "+973", country: "Bahrain", flag: "🇧🇭" },
  { code: "+968", country: "Oman", flag: "🇴🇲" },
  { code: "+965", country: "Kuwait", flag: "🇰🇼" },
  { code: "+962", country: "Jordan", flag: "🇯🇴" },
  { code: "+961", country: "Lebanon", flag: "🇱🇧" },
  { code: "+20", country: "Egypt", flag: "🇪🇬" },
  { code: "+212", country: "Morocco", flag: "🇲🇦" },
  { code: "+44", country: "UK", flag: "🇬🇧" },
  { code: "+1", country: "USA/Canada", flag: "🇺🇸" },
  { code: "+33", country: "France", flag: "🇫🇷" },
  { code: "+49", country: "Germany", flag: "🇩🇪" },
  { code: "+91", country: "India", flag: "🇮🇳" },
  { code: "+92", country: "Pakistan", flag: "🇵🇰" },
  { code: "+63", country: "Philippines", flag: "🇵🇭" },
  { code: "+62", country: "Indonesia", flag: "🇮🇩" },
  { code: "+60", country: "Malaysia", flag: "🇲🇾" },
  { code: "+90", country: "Turkey", flag: "🇹🇷" },
];

type LoginMethod = "options" | "phone" | "email";

export const LoginScreen: React.FC<LoginScreenProps> = ({ navigation }) => {
  const [loading, setLoading] = useState(false);
  const [loginMethod, setLoginMethod] = useState<LoginMethod>("options");
  const [selectedCountry, setSelectedCountry] = useState<CountryCode>(
    COUNTRY_CODES[0],
  );
  const [showCountryPicker, setShowCountryPicker] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState("");
  const [email, setEmail] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  // Remove password entirely

  const handleFacebookLogin = async () => {
    Alert.alert(
      "Coming Soon",
      "Facebook sign-in will be available soon. Please use phone or email to sign in.",
      [{ text: "OK" }],
    );
  };

  const clearError = () => {
    if (errorMessage) setErrorMessage("");
  };

  const validatePhoneNumber = (phone: string): boolean => {
    const cleanPhone = phone.replace(/\s/g, "");
    if (cleanPhone.length < 7) {
      setErrorMessage("Please enter a valid phone number (at least 7 digits)");
      return false;
    }
    if (!/^\d+$/.test(cleanPhone)) {
      setErrorMessage("Phone number should contain only digits");
      return false;
    }
    return true;
  };

  const validateEmail = (emailValue: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(emailValue)) {
      setErrorMessage("Please enter a valid email address");
      return false;
    }
    return true;
  };

  // PHONE LOGIN stays same
  const handlePhoneSubmit = async () => {
    clearError();
    if (!validatePhoneNumber(phoneNumber)) {
      return;
    }

    setLoading(true);
    try {
      const cleanPhone = phoneNumber.replace(/\s/g, "");
      const fullPhone = `${selectedCountry.code}${cleanPhone}`;

      let result;
      try {
        result = await apiService.login({ phone: fullPhone });
      } catch (loginError: any) {
        if (
          loginError?.response?.status === 401 ||
          loginError?.response?.status === 404
        ) {
          result = await apiService.register({ phone: fullPhone });
        } else {
          throw loginError;
        }
      }

      await handleSuccessfulLogin(result);
    } catch (error: any) {
      console.log("Phone login error:", error);
      const errorMsg =
        error?.response?.data?.error ||
        "Unable to sign in. Please check your phone number and try again.";
      setErrorMessage(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  // NEW EMAIL OTP
  const handleEmailSubmit = async () => {
    clearError();
    if (!validateEmail(email)) {
      return;
    }

    setLoading(true);
    try {
      const response = await apiService.requestEmailOtp({ email });

      if (response?.success) {
        navigation.navigate("OtpScreen", { email });
      } else {
        setErrorMessage("Failed to send OTP. Try again.");
      }
    } catch (error: any) {
      console.log("Email OTP error:", error);
      const errorMsg =
        error?.response?.data?.error || "Failed to send OTP. Please try again.";
      setErrorMessage(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleSuccessfulLogin = async (result: any) => {
    if (result?.user) {
      await storageService.updateUserSettings({
        emirate: result.user.emirate || null,
        hasSeenTutorial: result.user.hasSeenTutorial ?? false,
        hasCompletedOnboarding: result.user.hasCompletedOnboarding ?? false,
        morningNotificationsEnabled: result.user.notificationsEnabled ?? true,
      });

      if (result.user.hasCompletedOnboarding) {
        navigation.reset({
          index: 0,
          routes: [{ name: "Main" }],
        });
      } else {
        navigation.replace("EmirateSelection");
      }
    } else {
      navigation.replace("EmirateSelection");
    }
  };

  const handleBackToOptions = () => {
    setLoginMethod("options");
    setPhoneNumber("");
    setEmail("");
    setErrorMessage("");
  };

  const renderCountryCodeItem = ({ item }: { item: CountryCode }) => (
    <TouchableOpacity
      style={styles.countryItem}
      onPress={() => {
        setSelectedCountry(item);
        setShowCountryPicker(false);
      }}
    >
      <Text style={styles.countryFlag}>{item.flag}</Text>
      <Text style={styles.countryName}>{item.country}</Text>
      <Text style={styles.countryCodeText}>{item.code}</Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.content}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        {/* HEADER */}
        <View style={styles.header}>
          <Text style={styles.welcomeText}>Welcome to</Text>
          <Text style={styles.logo}>THE LAMORAH</Text>
          <Text style={styles.subtitle}>Sign in to meet your next abaya.</Text>
        </View>

        <View style={styles.buttonsContainer}>
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#FFD700" />
              <Text style={styles.loadingText}>Sending...</Text>
            </View>
          ) : loginMethod === "phone" ? (
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Enter your phone number</Text>

              <View style={styles.phoneInputRow}>
                <TouchableOpacity
                  style={styles.countryCodeButton}
                  onPress={() => setShowCountryPicker(true)}
                >
                  <Text style={styles.countryFlag}>{selectedCountry.flag}</Text>
                  <Text style={styles.selectedCountryCode}>
                    {selectedCountry.code}
                  </Text>
                  <Text style={styles.dropdownArrow}>▼</Text>
                </TouchableOpacity>

                <TextInput
                  style={styles.phoneInput}
                  value={phoneNumber}
                  onChangeText={(text) => {
                    setPhoneNumber(text);
                    clearError();
                  }}
                  placeholder="Enter phone number"
                  placeholderTextColor="#666"
                  keyboardType="phone-pad"
                  maxLength={15}
                  autoFocus
                />
              </View>

              {errorMessage ? (
                <Text style={styles.errorText}>{errorMessage}</Text>
              ) : null}

              <TouchableOpacity
                style={styles.submitButton}
                onPress={handlePhoneSubmit}
              >
                <Text style={styles.submitButtonText}>Continue</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.switchMethodButton}
                onPress={() => setLoginMethod("email")}
              >
                <Text style={styles.switchMethodText}>Use email instead</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.backButton}
                onPress={handleBackToOptions}
              >
                <Text style={styles.backButtonText}>
                  Back to sign in options
                </Text>
              </TouchableOpacity>
            </View>
          ) : loginMethod === "email" ? (
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Sign in with email</Text>

              <TextInput
                style={styles.emailInput}
                value={email}
                onChangeText={(text) => {
                  setEmail(text);
                  clearError();
                }}
                placeholder="Email address"
                placeholderTextColor="#666"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoFocus
              />

              {errorMessage ? (
                <Text style={styles.errorText}>{errorMessage}</Text>
              ) : null}

              <TouchableOpacity
                style={styles.submitButton}
                onPress={handleEmailSubmit}
              >
                <Text style={styles.submitButtonText}>Send OTP</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.switchMethodButton}
                onPress={() => setLoginMethod("phone")}
              >
                <Text style={styles.switchMethodText}>
                  Use phone number instead
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.backButton}
                onPress={handleBackToOptions}
              >
                <Text style={styles.backButtonText}>
                  Back to sign in options
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              {/* FACEBOOK */}
              <TouchableOpacity
                style={styles.facebookButton}
                onPress={handleFacebookLogin}
              >
                <Text style={styles.facebookIcon}>f</Text>
                <Text style={styles.facebookButtonText}>
                  Continue with Facebook
                </Text>
              </TouchableOpacity>

              {/* PHONE */}
              <TouchableOpacity
                style={styles.phoneButton}
                onPress={() => setLoginMethod("phone")}
              >
                <Text style={styles.phoneIcon}>📱</Text>
                <Text style={styles.phoneButtonText}>
                  Continue with Phone Number
                </Text>
              </TouchableOpacity>

              {/* EMAIL */}
              <TouchableOpacity
                style={styles.emailButton}
                onPress={() => setLoginMethod("email")}
              >
                <Text style={styles.emailIcon}>✉️</Text>
                <Text style={styles.emailButtonText}>Continue with Email</Text>
              </TouchableOpacity>
            </>
          )}
        </View>

        {/* FOOTER */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            By continuing, you agree to our{" "}
          </Text>
          <View style={styles.linksRow}>
            <TouchableOpacity onPress={() => navigation.navigate("Terms")}>
              <Text style={styles.link}>Terms & Conditions</Text>
            </TouchableOpacity>
            <Text style={styles.footerText}> and </Text>
            <TouchableOpacity onPress={() => navigation.navigate("Privacy")}>
              <Text style={styles.link}>Privacy Policy</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>

      {/* COUNTRY PICKER */}
      <Modal
        visible={showCountryPicker}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowCountryPicker(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Country</Text>

              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setShowCountryPicker(false)}
              >
                <Text style={styles.closeButtonText}>✕</Text>
              </TouchableOpacity>
            </View>

            <FlatList
              data={COUNTRY_CODES}
              renderItem={renderCountryCodeItem}
              keyExtractor={(item) => item.code}
              showsVerticalScrollIndicator={false}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
  },
  content: {
    flex: 1,
    paddingHorizontal: 30,
    justifyContent: "space-between",
    paddingVertical: 60,
  },
  header: {
    alignItems: "center",
    marginTop: 80,
  },
  welcomeText: {
    fontSize: 18,
    color: "#999",
    fontWeight: "300",
    letterSpacing: 1,
    marginBottom: 8,
  },
  logo: {
    fontSize: 36,
    fontWeight: "300",
    color: "#FFD700",
    letterSpacing: 6,
    marginBottom: 20,
  },
  subtitle: {
    fontSize: 16,
    color: "#FFF",
    fontWeight: "300",
    textAlign: "center",
    letterSpacing: 0.5,
  },
  buttonsContainer: {
    gap: 16,
  },
  loadingContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 40,
  },
  loadingText: {
    color: "#999",
    fontSize: 14,
    marginTop: 12,
  },

  /* AUTH BUTTONS */
  facebookButton: {
    backgroundColor: "#1877F2",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    borderRadius: 12,
    gap: 12,
  },
  facebookIcon: {
    fontSize: 24,
    color: "#FFF",
  },
  facebookButtonText: {
    color: "#FFF",
    fontSize: 16,
  },
  phoneButton: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: "#FFD700",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    borderRadius: 12,
    gap: 12,
  },
  phoneIcon: { fontSize: 20 },
  phoneButtonText: {
    color: "#FFD700",
    fontSize: 16,
  },
  emailButton: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: "#666",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    borderRadius: 12,
    gap: 12,
  },
  emailIcon: { fontSize: 20 },
  emailButtonText: {
    color: "#FFF",
    fontSize: 16,
  },

  /* INPUT FIELDS */
  inputContainer: { gap: 16 },
  inputLabel: {
    color: "#FFF",
    fontSize: 16,
    textAlign: "center",
    marginBottom: 8,
  },
  phoneInputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  countryCodeButton: {
    backgroundColor: "#1a1a1a",
    paddingVertical: 16,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#333",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  countryFlag: { fontSize: 20 },
  selectedCountryCode: {
    color: "#FFF",
    fontSize: 16,
  },
  dropdownArrow: { color: "#666", fontSize: 10 },
  phoneInput: {
    flex: 1,
    backgroundColor: "#1a1a1a",
    padding: 16,
    borderRadius: 12,
    borderColor: "#333",
    borderWidth: 1,
    color: "#FFF",
  },
  emailInput: {
    backgroundColor: "#1a1a1a",
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#333",
    color: "#FFF",
  },

  /* ERROR */
  errorText: {
    color: "#FF6B6B",
    textAlign: "center",
  },

  /* SUBMIT BUTTON */
  submitButton: {
    backgroundColor: "#FFD700",
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
  },
  submitButtonText: {
    color: "#000",
    fontSize: 16,
    fontWeight: "600",
  },

  /* SWITCH BUTTONS */
  switchMethodButton: { alignItems: "center" },
  switchMethodText: {
    color: "#FFD700",
    fontSize: 14,
  },
  backButton: { alignItems: "center" },
  backButtonText: {
    color: "#999",
    fontSize: 14,
  },

  /* FOOTER */
  footer: { alignItems: "center" },
  footerText: { color: "#666", fontSize: 13 },
  linksRow: { flexDirection: "row", alignItems: "center" },
  link: {
    color: "#FFD700",
    textDecorationLine: "underline",
  },

  /* MODAL */
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.8)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#1a1a1a",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "70%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    padding: 20,
    borderBottomWidth: 1,
    borderColor: "#333",
  },
  modalTitle: {
    color: "#FFF",
    fontSize: 18,
  },
  closeButton: {
    padding: 4,
  },
  closeButtonText: {
    color: "#999",
    fontSize: 20,
  },
  countryItem: {
    flexDirection: "row",
    padding: 16,
    borderBottomColor: "#222",
    borderBottomWidth: 1,
    gap: 12,
  },
  countryName: {
    flex: 1,
    color: "#FFF",
  },
  countryCodeText: { color: "#999" },
});
