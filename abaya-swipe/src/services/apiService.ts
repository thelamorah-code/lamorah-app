import axios from "axios";

// FINAL BACKEND URL (Replit — public & correct)
const BACKEND_URL =
  "https://dbe3b840-8dc0-47e5-9296-51ff3bb81591-00-35yjk0dqipuoz.spock.replit.dev:3000/api";

const api = axios.create({
  baseURL: BACKEND_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

export default api;
