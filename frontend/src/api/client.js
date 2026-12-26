import axios from 'axios';

const TOKEN_KEY = 'fitpulse_token';

export const getStoredToken = () => localStorage.getItem(TOKEN_KEY);
export const setStoredToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearStoredToken = () => localStorage.removeItem(TOKEN_KEY);

const baseURL = import.meta.env.VITE_API_URL || '/api/v1';

export const api = axios.create({
  baseURL,
  timeout: 45000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && getStoredToken()) {
      clearStoredToken();
      window.dispatchEvent(new Event('fitpulse:unauthorized'));
    }
    return Promise.reject(error);
  }
);

export function extractErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  const data = error?.response?.data;
  if (data?.details && Array.isArray(data.details) && data.details.length > 0) {
    return data.details
      .map((d) => (d.field ? `${d.field}: ${d.message}` : d.message))
      .join(' | ');
  }
  if (data?.message) return data.message;
  if (error?.message === 'Network Error') {
    return 'Cannot reach the API server. Make sure the backend is running on port 5000.';
  }
  return fallback;
}
