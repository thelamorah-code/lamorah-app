import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";

const BACKEND_URL =
  "https://dbe3b840-8dc0-47e5-9296-51ff3bb81591-00-35yjk0dqipuoz.spock.replit.dev:3000/api";

const api = axios.create({
  baseURL: BACKEND_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem("authToken");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

interface LoginParams {
  phone?: string;
  email?: string;
  password?: string;
}

interface RegisterParams {
  phone?: string;
  email?: string;
  password?: string;
  name?: string;
  emirate?: string;
}

interface AuthResponse {
  user: {
    id: string;
    phone: string | null;
    email: string | null;
    name: string | null;
    emirate: string | null;
    isAdmin: boolean;
    hasCompletedOnboarding?: boolean;
    hasSeenTutorial?: boolean;
    notificationsEnabled?: boolean;
  };
  token: string;
}

export const apiService = {
  async login(params: LoginParams): Promise<AuthResponse> {
    const response = await api.post("/auth/login", params);
    if (response.data.token) {
      await AsyncStorage.setItem("authToken", response.data.token);
    }
    return response.data;
  },

  async register(params: RegisterParams): Promise<AuthResponse> {
    const response = await api.post("/auth/register", params);
    if (response.data.token) {
      await AsyncStorage.setItem("authToken", response.data.token);
    }
    return response.data;
  },

  async facebookLogin(params: {
    facebookId: string;
    name?: string;
    email?: string;
  }): Promise<AuthResponse> {
    const response = await api.post("/auth/facebook", params);
    if (response.data.token) {
      await AsyncStorage.setItem("authToken", response.data.token);
    }
    return response.data;
  },

  // ⭐ NEW — REQUEST EMAIL OTP
  async requestEmailOtp(params: { email: string }) {
    const response = await api.post("/auth/send-email-otp", params);
    return response.data;
  },

  // ⭐ NEW — VERIFY EMAIL OTP
  async verifyEmailOtp(params: { email: string; otp: string }) {
    const response = await api.post("/auth/verify-email-otp", {
      email: params.email,
      code: params.otp,
    });

    if (response.data.token) {
      await AsyncStorage.setItem("authToken", response.data.token);
    }

    return response.data;
  },

  async getMe(): Promise<AuthResponse["user"]> {
    const response = await api.get("/auth/me");
    return response.data;
  },

  async logout(): Promise<void> {
    await AsyncStorage.removeItem("authToken");
  },

  getAxiosInstance() {
    return api;
  },
};

export default api;
