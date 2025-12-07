import axios from "axios";

// THE LAMORAH Backend – Replit public URL
const api = axios.create({
  baseURL:
    "https://dbe3b840-8dc0-47e5-9296-51ff3bb81591-00-35yjk0dqipuoz.spock.replit.dev:3000/api",
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("adminToken");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 || error.response?.status === 403) {
      localStorage.removeItem("adminToken");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  },
);

export default api;
