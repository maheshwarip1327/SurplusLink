import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { api, decodeJwtPayload } from '../services/api';

const AuthContext = createContext(null);
const TOKEN_KEY = 'surpluslink_token';
const PROFILE_META_KEY = 'surpluslink_profile_meta';

function readStoredProfiles() {
  try {
    return JSON.parse(localStorage.getItem(PROFILE_META_KEY) || '{}');
  } catch {
    return {};
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => {
    const raw = localStorage.getItem(TOKEN_KEY) || '';
    const parsed = decodeJwtPayload(raw);
    if (!parsed) {
      localStorage.removeItem(TOKEN_KEY);
      return '';
    }
    return raw;
  });

  const user = useMemo(() => {
    const payload = decodeJwtPayload(token);
    if (!payload) return null;
    const profiles = readStoredProfiles();
    const cached = profiles[payload.email] || {};
    return {
      id: payload.id,
      role: payload.role,
      email: payload.email,
      exp: payload.exp,
      name: cached.name || payload.email?.split('@')[0] || 'Member',
      city: cached.city || '',
      state: cached.state || '',
      address: cached.address || '',
      phone: cached.phone || '',
      pincode: cached.pincode || '',
    };
  }, [token]);

  const login = useCallback(async (email, password) => {
    const res = await api.login({ email, password });
    localStorage.setItem(TOKEN_KEY, res.Token);
    setToken(res.Token);
    return decodeJwtPayload(res.Token);
  }, []);

  const register = useCallback(async (form) => {
    const res = await api.register(form);
    const profiles = readStoredProfiles();
    profiles[form.email.trim().toLowerCase()] = {
      name: form.name.trim(),
      city: form.city.trim(),
      state: form.state.trim(),
      address: form.address.trim(),
      phone: form.phone.trim(),
      pincode: form.pincode.trim(),
    };
    localStorage.setItem(PROFILE_META_KEY, JSON.stringify(profiles));
    return res;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setToken('');
  }, []);

  const value = useMemo(
    () => ({
      token,
      user,
      isAuthenticated: Boolean(user),
      login,
      register,
      logout,
    }),
    [token, user, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

export function getRoleHomePath(role) {
  switch (role) {
    case 'Donor':
      return '/donor/dashboard';
    case 'Receiver':
      return '/receiver/dashboard';
    case 'Volunteer':
      return '/volunteer/dashboard';
    case 'Admin':
      return '/admin/dashboard';
    default:
      return '/';
  }
}
