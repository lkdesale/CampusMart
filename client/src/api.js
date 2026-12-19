import axios from 'axios';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api' });

// Attach the saved JWT to every request.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Turn any axios error into a readable message for the UI.
export function errorMessage(err) {
  if (err.response?.data?.message) return err.response.data.message;
  if (err.request) return 'Cannot reach the server. Check that the API is running.';
  return 'Something went wrong. Try again.';
}

export const formatPrice = (n) => `₹${Number(n).toLocaleString('en-IN')}`;

export const CATEGORIES = ['books', 'electronics', 'furniture', 'cycles', 'clothing', 'stationery', 'other'];
export const CONDITIONS = ['new', 'like-new', 'good', 'fair'];

export default api;
