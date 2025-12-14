import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";

const BACKEND_BASE =
  "https://dbe3b840-8dc0-47e5-9296-51ff3bb81591-00-35yjk0dqipuoz.spock.replit.dev:3000";
const BACKEND_URL = `${BACKEND_BASE}/api`;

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

export interface ApiAbaya {
  id: string;
  name: string;
  brand: string;
  price: number;
  category: string;
  description: string;
  material: string;
  fabric?: string;
  style?: string;
  colors?: string[];
  images: { id: string; url: string; order: number }[];
  isActive: boolean;
}

export interface ApiUser {
  id: string;
  email: string | null;
  name: string | null;
  emirate: string | null;
}

export const apiService = {
  async login(params: LoginParams): Promise<AuthResponse> {
    const response = await api.post("/auth/login", params);
    if (response.data.token) {
      await AsyncStorage.setItem("authToken", response.data.token);
    }
    return response.data;
  },

  async isLoggedIn(): Promise<boolean> {
    const token = await AsyncStorage.getItem("authToken");
    return !!token;
  },

  async getCurrentUser(): Promise<ApiUser | null> {
    try {
      const response = await api.get("/auth/me");
      return response.data;
    } catch {
      return null;
    }
  },

  async getPersonalizedFeed(params?: { category?: string; limit?: number }): Promise<ApiAbaya[]> {
    try {
      const token = await AsyncStorage.getItem("authToken");
      const endpoint = token ? "/abayas/personalized" : "/abayas";
      const response = await api.get(endpoint, { params });
      return response.data;
    } catch (error) {
      console.error("Failed to fetch abayas:", error);
      return [];
    }
  },

  async swipeAbaya(abayaId: string, direction: "left" | "right"): Promise<void> {
    try {
      await api.post(`/abayas/${abayaId}/swipe`, { direction });
    } catch (error) {
      console.error("Failed to record swipe:", error);
    }
  },

  async saveAbaya(abayaId: string): Promise<void> {
    try {
      await api.post(`/abayas/${abayaId}/save`);
    } catch (error) {
      console.error("Failed to save abaya:", error);
    }
  },

  async unsaveAbaya(abayaId: string): Promise<void> {
    try {
      await api.delete(`/abayas/${abayaId}/save`);
    } catch (error) {
      console.error("Failed to unsave abaya:", error);
    }
  },

  async revealAbaya(abayaId: string): Promise<void> {
    try {
      await api.post(`/abayas/${abayaId}/reveal`);
    } catch (error) {
      console.error("Failed to record reveal:", error);
    }
  },

  transformApiAbayaToLocal(apiAbaya: ApiAbaya): any {
    return {
      id: apiAbaya.id,
      name: apiAbaya.name,
      brand: apiAbaya.brand,
      price: apiAbaya.price,
      category: apiAbaya.category,
      description: apiAbaya.description,
      fabric: apiAbaya.fabric || apiAbaya.material || "",
      style: apiAbaya.style || "",
      color: apiAbaya.colors?.[0] || "Black",
      images: apiAbaya.images.map((img) => {
        // Convert relative URLs to full URLs
        if (img.url.startsWith("/")) {
          return `${BACKEND_BASE}${img.url}`;
        }
        return img.url;
      }),
      tags: [],
    };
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

  async requestOpinion(params: {
    abayaId: string;
    friendName: string;
    friendPhone: string;
    message?: string;
  }): Promise<{ success: boolean; opinionRequest: any; smsLink: string }> {
    const response = await api.post("/friends/opinion-request", params);
    return response.data;
  },

  async createGiftOrder(params: {
    abayaId: string;
    recipientName: string;
    recipientPhone: string;
    message?: string;
    notifyNow?: boolean;
  }): Promise<{ order: any; sizingUrl: string }> {
    const response = await api.post("/gifts", params);
    return response.data;
  },

  getAxiosInstance() {
    return api;
  },

  async createCheckoutPayment(params?: { 
    test?: boolean;
    shippingAddress?: {
      name: string;
      phone: string;
      email: string;
      address: string;
      city: string;
      emirate: string;
      country: string;
      postalCode?: string;
    };
    billingAddress?: {
      name: string;
      phone: string;
      email: string;
      address: string;
      city: string;
      emirate: string;
      country: string;
      postalCode?: string;
    };
    cartItems?: {
      abayaId: string;
      quantity?: number;
      isCustom?: boolean;
      customSize?: string;
      customNotes?: string;
      selectedColor?: string;
    }[];
  }): Promise<{
    orderId: string;
    paymentIntentId: string;
    redirectUrl: string;
    amount: number;
    status: string;
  }> {
    const response = await api.post('/checkout/create-payment', params || {});
    return response.data;
  },

  async verifyPayment(orderId: string): Promise<{
    success: boolean;
    status: string;
    orderId?: string;
    message?: string;
    error?: string;
  }> {
    const response = await api.get(`/checkout/verify-payment/${orderId}`);
    return response.data;
  },
};

export default api;
