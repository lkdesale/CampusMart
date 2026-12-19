import { createContext, useContext, useEffect, useState } from 'react';
import api from '../api';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('token')));

  // Restore the session on page load.
  useEffect(() => {
    if (!localStorage.getItem('token')) return;
    api
      .get('/auth/me')
      .then((res) => setUser(res.data.user))
      .catch(() => localStorage.removeItem('token'))
      .finally(() => setLoading(false));
  }, []);

  const authenticate = async (path, payload) => {
    const { data } = await api.post(path, payload);
    localStorage.setItem('token', data.token);
    setUser(data.user);
  };

  const login = (payload) => authenticate('/auth/login', payload);
  const register = (payload) => authenticate('/auth/register', payload);
  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
  };

  const toggleWishlist = async (listingId) => {
    const saved = user.wishlist.includes(listingId);
    const { data } = saved ? await api.delete(`/wishlist/${listingId}`) : await api.post(`/wishlist/${listingId}`);
    setUser((u) => ({ ...u, wishlist: data.wishlist }));
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, toggleWishlist }}>
      {children}
    </AuthContext.Provider>
  );
}
