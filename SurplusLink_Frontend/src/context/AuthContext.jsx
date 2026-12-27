import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, decodeJwtPayload } from '../services/api';
import { disconnectSocket } from '../services/socket';

const AuthContext = createContext(null);
const TOKEN_KEY = 'surpluslink_token';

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

  const [profile, setProfile] = useState(null);

  const jwtUser = useMemo(() => {
    const payload = decodeJwtPayload(token);
    if (!payload) return null;
    return {
      id: payload.id,
      role: payload.role,
      email: payload.email,
      exp: payload.exp,
      name: payload.email?.split('@')[0] || 'Member',
    };
  }, [token]);

  const refreshProfile = useCallback(async (overrideToken = null) => {
    const active = overrideToken || token;
    if (!active) {
      setProfile(null);
      return null;
    }
    try {
      const me = await api.getProfile(active);
      setProfile(me);
      return me;
    } catch (err) {
      if (err.status === 401) {
        localStorage.removeItem(TOKEN_KEY);
        setToken('');
        setProfile(null);
      }
      return null;
    }
  }, [token]);

  useEffect(() => {
    if (token) {
      refreshProfile(token);
    } else {
      setProfile(null);
    }
  }, [token, refreshProfile]);

  const user = useMemo(() => {
    if (!jwtUser) return null;
    if (!profile) return jwtUser;
    return {
      ...jwtUser,
      ...profile,
      id: profile._id || jwtUser.id,
    };
  }, [jwtUser, profile]);

  const login = useCallback(async (email, password) => {
    const res = await api.login({ email, password });
    const receivedToken = res?.Token || res?.token;
    const decoded = decodeJwtPayload(receivedToken);
    if (!receivedToken || !decoded) {
      throw new Error(res?.message || 'Unable to establish a valid login session. Please check the server connection.');
    }
    localStorage.setItem(TOKEN_KEY, receivedToken);
    setToken(receivedToken);
    if (res?.user) {
      setProfile(res.user);
    }
    return {
      ...decoded,
      role: decoded.role || res?.user?.role,
    };
  }, []);

  const register = useCallback(async (form) => {
    return api.register(form);
  }, []);

  const logout = useCallback(() => {
    disconnectSocket();
    localStorage.removeItem(TOKEN_KEY);
    setToken('');
    setProfile(null);
  }, []);

  const value = useMemo(
    () => ({
      token,
      user,
      isAuthenticated: Boolean(user),
      login,
      register,
      logout,
      refreshProfile,
      setProfile,
    }),
    [token, user, login, register, logout, refreshProfile]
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
