import axios from "axios";

// Detect Replit backend automatically.
// Later, when you give me your Preview URL, I will replace the fallback.
const BACKEND_URL =
  process.env.EXPO_PUBLIC_API_URL || "https://your-backend-url.repl.co/api"; // temporary placeholder

const api = axios.create({
  baseURL: BACKEND_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

export default api;
