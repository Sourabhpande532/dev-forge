import axios from "axios";

const TOKEN_STORAGE_KEY = "eventhub_token";

/**
 * Normalize VITE_API_URL so trailing slashes never cause double-slashes (`//events`)
 * and a root backend URL without `/api` still resolves to `/api`.
 */
export function resolveApiBaseUrl(rawUrl = import.meta.env.VITE_API_URL) {
  const fallback = "http://localhost:5000/api";
  if (!rawUrl || !String(rawUrl).trim()) {
    return fallback;
  }

  const trimmed = String(rawUrl).trim().replace(/\/+$/, "");
  return trimmed.endsWith("/api") ? trimmed : `${trimmed}/api`;
}

/**
 * Retrieve the JWT token from either localStorage ("Remember Me")
 * or sessionStorage (current browser tab session).
 */
export function getStoredToken() {
  return (
    localStorage.getItem(TOKEN_STORAGE_KEY) ||
    sessionStorage.getItem(TOKEN_STORAGE_KEY)
  );
}

/**
 * Persist the JWT token cleanly according to the optional "Remember Me" choice.
 */
export function setStoredToken(token, rememberMe = true) {
  clearStoredToken();
  if (rememberMe) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
  }
}

export function clearStoredToken() {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  sessionStorage.removeItem(TOKEN_STORAGE_KEY);
}

/**
 * Extract a consistent human-readable error message from Axios error responses.
 */
export function extractApiError(
  error,
  fallback = "Something went wrong. Please try again.",
) {
  return error?.response?.data?.message || error?.message || fallback;
}

/**
 * Configured Axios instance shared across all Redux thunks and API calls.
 *
 * Interview Tip:
 * Using a request interceptor keeps JWT header attachment centralized in one file
 * instead of repeating `{ headers: { Authorization: ... } }` in every component.
 */
const axiosInstance = axios.create({
  baseURL: resolveApiBaseUrl(),
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
});

axiosInstance.interceptors.request.use(
  (config) => {
    const token = getStoredToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

export default axiosInstance;
