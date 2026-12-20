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
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;

export function imageFileError(file) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    return 'Choose a JPEG, PNG, or WebP product photo.';
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return 'Product photos must be 5 MB or smaller.';
  }
  return '';
}

export async function uploadListingImage(file) {
  const res = await api.post('/listing-images', file, {
    headers: { 'Content-Type': file.type },
  });
  return res.data.imageUrl;
}

export async function deleteListingImage(imageUrl) {
  const match = imageUrl.match(/^\/api\/listing-images\/([a-f\d]{24})$/i);
  if (!match) throw new Error('The uploaded photo URL is invalid.');
  return api.delete(`/listing-images/${match[1]}`);
}

export function resolveImageUrl(imageUrl) {
  if (!imageUrl?.startsWith('/api/listing-images/')) return imageUrl;

  const apiBase = api.defaults.baseURL;
  return /^https?:\/\//i.test(apiBase)
    ? new URL(imageUrl, apiBase).toString()
    : imageUrl;
}

export default api;
