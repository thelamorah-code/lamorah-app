import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ActivityIndicator,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
} from "react-native";

import { apiService } from "../services/apiService";
import { storageService } from "../services/storageService";

const { width } = Dimensions.get("window");
const OTP_BOX_SIZE = Math.min(48, (width - 80) / 6 - 8);

interface OtpScreenProps {
  navigation: any;
  route: {
    params: {
      email: string;
    };
  };
}

export const OtpScreen: React.FC<OtpScreenProps> = ({ navigation, route }) => {
  const { email } = route.params;
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [countdown, setCountdown] = useState(0);

  const inputRefs = useRef<(TextInput | null)[]>([]);

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  const handleOtpChange = (value: string, index: number) => {
    // Handle paste - if value is 6 digits, fill all boxes
    if (value.length === 6 && /^\d{6}$/.test(value)) {
      const digits = value.split("");
      setOtp(digits);
      setErrorMessage("");
      inputRefs.current[5]?.focus();
      handleVerify(value);
      return;
    }

    // Handle paste of longer string containing 6 digits
    const digitsOnly = value.replace(/\D/g, "");
    if (digitsOnly.length >= 6) {
      const digits = digitsOnly.slice(0, 6).split("");
      setOtp(digits);
      setErrorMessage("");
      inputRefs.current[5]?.focus();
      handleVerify(digits.join(""));
      return;
    }

    // Single digit input
    if (value.length > 1) {
      value = value.charAt(value.length - 1);
    }

    if (!/^\d*$/.test(value)) return;

    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);
    setErrorMessage("");

    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    if (newOtp.every((digit) => digit !== "") && newOtp.join("").length === 6) {
      handleVerify(newOtp.join(""));
    }
  };

  const handleKeyPress = (e: any, index: number) => {
    if (e.nativeEvent.key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = async (code?: string) => {
    const otpCode = code || otp.join("");

    if (otpCode.length !== 6) {
      setErrorMessage("Please enter the 6-digit code");
      return;
    }

    setLoading(true);
    setErrorMessage("");

    try {
      const response = await apiService.verifyEmailOtp({
        email,
        otp: otpCode,
      });

      if (response?.user) {
        await storageService.updateUserSettings({
          emirate: response.user.emirate || null,
          hasSeenTutorial: response.user.hasSeenTutorial ?? false,
          hasCompletedOnboarding: response.user.hasCompletedOnboarding ?? false,
          morningNotificationsEnabled: response.user.notificationsEnabled ?? true,
        });

        if (response.user.hasCompletedOnboarding) {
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
    } catch (error: any) {
      console.log("OTP verify error:", error);
      const errorMsg =
        error?.response?.data?.error || "Invalid or expired code. Please try again.";
      setErrorMessage(errorMsg);
      setOtp(["", "", "", "", "", ""]);
      inputRefs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (countdown > 0) return;

    setResending(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      await apiService.requestEmailOtp({ email });
      setSuccessMessage("A new code has been sent to your email");
      setCountdown(60);
      setOtp(["", "", "", "", "", ""]);
      inputRefs.current[0]?.focus();
    } catch (error: any) {
      console.log("Resend OTP error:", error);
      setErrorMessage("Failed to resend code. Please try again.");
    } finally {
      setResending(false);
    }
  };

  const maskedEmail = email.replace(/(.{2})(.*)(@.*)/, "$1***$3");

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.content}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backButtonText}>← Back</Text>
        </TouchableOpacity>

        <View style={styles.header}>
          <Text style={styles.logo}>THE LAMORAH</Text>
          <Text style={styles.title}>Verify your email</Text>
          <Text style={styles.subtitle}>
            Enter the 6-digit code we sent to
          </Text>
          <Text style={styles.emailText}>{maskedEmail}</Text>
        </View>

        <View style={styles.otpContainer}>
          {otp.map((digit, index) => (
            <TextInput
              key={index}
              ref={(ref) => { inputRefs.current[index] = ref; }}
              style={[
                styles.otpInput,
                digit ? styles.otpInputFilled : null,
                errorMessage ? styles.otpInputError : null,
              ]}
              value={digit}
              onChangeText={(value) => handleOtpChange(value, index)}
              onKeyPress={(e) => handleKeyPress(e, index)}
              keyboardType="number-pad"
              maxLength={1}
              autoFocus={index === 0}
              selectTextOnFocus
            />
          ))}
        </View>

        {errorMessage ? (
          <Text style={styles.errorText}>{errorMessage}</Text>
        ) : null}

        {successMessage ? (
          <Text style={styles.successText}>{successMessage}</Text>
        ) : null}

        <TouchableOpacity
          style={[styles.verifyButton, loading && styles.verifyButtonDisabled]}
          onPress={() => handleVerify()}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#000" />
          ) : (
            <Text style={styles.verifyButtonText}>Verify</Text>
          )}
        </TouchableOpacity>

        <View style={styles.resendContainer}>
          <Text style={styles.resendText}>Didn't receive the code? </Text>
          {resending ? (
            <ActivityIndicator size="small" color="#FFD700" />
          ) : countdown > 0 ? (
            <Text style={styles.countdownText}>Resend in {countdown}s</Text>
          ) : (
            <TouchableOpacity onPress={handleResendOtp}>
              <Text style={styles.resendLink}>Resend</Text>
            </TouchableOpacity>
          )}
        </View>
      </KeyboardAvoidingView>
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
    paddingVertical: 20,
  },
  backButton: {
    marginBottom: 40,
  },
  backButtonText: {
    color: "#999",
    fontSize: 16,
  },
  header: {
    alignItems: "center",
    marginBottom: 50,
  },
  logo: {
    fontSize: 28,
    fontWeight: "300",
    color: "#FFD700",
    letterSpacing: 6,
    marginBottom: 30,
  },
  title: {
    fontSize: 24,
    fontWeight: "300",
    color: "#FFF",
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 16,
    color: "#999",
    textAlign: "center",
  },
  emailText: {
    fontSize: 16,
    color: "#FFD700",
    marginTop: 8,
  },
  otpContainer: {
    flexDirection: "row",
    justifyContent: "center",
    paddingHorizontal: 16,
    marginBottom: 30,
  },
  otpInput: {
    flex: 1,
    maxWidth: 50,
    aspectRatio: 0.85,
    marginHorizontal: 4,
    backgroundColor: "#1a1a1a",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#333",
    color: "#FFF",
    fontSize: 22,
    textAlign: "center",
    fontWeight: "500",
  },
  otpInputFilled: {
    borderColor: "#FFD700",
  },
  otpInputError: {
    borderColor: "#FF6B6B",
  },
  errorText: {
    color: "#FF6B6B",
    textAlign: "center",
    marginBottom: 20,
  },
  successText: {
    color: "#4CAF50",
    textAlign: "center",
    marginBottom: 20,
  },
  verifyButton: {
    backgroundColor: "#FFD700",
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 24,
  },
  verifyButtonDisabled: {
    opacity: 0.7,
  },
  verifyButtonText: {
    color: "#000",
    fontSize: 16,
    fontWeight: "600",
  },
  resendContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
  resendText: {
    color: "#999",
    fontSize: 14,
  },
  resendLink: {
    color: "#FFD700",
    fontSize: 14,
    fontWeight: "500",
  },
  countdownText: {
    color: "#666",
    fontSize: 14,
  },
});
