import axios from "axios";
import { getToken, clearSession } from "../utils/storage";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: { "Content-Type": "application/json" },
  timeout: 20000,
});

// Attach the JWT to every request.
api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// A 401 on any protected call means the token is missing, bad or expired.
// A 401 from /auth/login just means wrong credentials, so leave that alone.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const isLoginCall = error.config?.url?.includes("/auth/login");
    if (status === 401 && !isLoginCall) {
      clearSession();
      window.dispatchEvent(new Event("auth:logout"));
    }
    return Promise.reject(error);
  }
);

// The backend has two error shapes:
//   validation: { success:false, errors:[{ msg, path, ... }] }
//   everything else: { success:false, message:"..." }
export function getErrorMessage(error, fallback = "Something went wrong. Please try again.") {
  if (error.response) {
    const data = error.response.data;
    if (data?.message) return data.message;
    if (Array.isArray(data?.errors) && data.errors.length) return data.errors[0].msg;
    return fallback;
  }
  if (error.request) return "Cannot reach the server. Check your connection and try again.";
  return fallback;
}

export default api;
