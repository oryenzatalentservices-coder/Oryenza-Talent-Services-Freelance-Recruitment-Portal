import React, { createContext, useContext, useState, useEffect } from 'react';
import { getCsrfToken } from '../utils/security';
import { api } from '../services/api';

const AuthContext = createContext(null);

function safeReadJson(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => safeReadJson('oryenza_auth_user'));
  const [adminUser, setAdminUser] = useState(() => safeReadJson('oryenza_admin_user'));
  const [csrfToken] = useState(() => getCsrfToken());

  useEffect(() => {
    if (user) {
      localStorage.setItem('oryenza_auth_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('oryenza_auth_user');
      localStorage.removeItem('oryenza_auth_token');
    }
  }, [user]);

  useEffect(() => {
    if (adminUser) {
      localStorage.setItem('oryenza_admin_user', JSON.stringify(adminUser));
    } else {
      localStorage.removeItem('oryenza_admin_user');
      localStorage.removeItem('oryenza_admin_token');
    }
  }, [adminUser]);

  const login = async (email, password) => {
    const normalizedEmail = email.trim().toLowerCase();
    try {
      const res = await api.login(normalizedEmail, password);
      if (res.success && res.user && res.token) {
        if (res.user.role === 'admin') {
          localStorage.setItem('oryenza_admin_token', res.token);
          localStorage.setItem('oryenza_admin_user', JSON.stringify(res.user));
          setAdminUser(res.user);
        } else {
          localStorage.setItem('oryenza_auth_token', res.token);
          localStorage.setItem('oryenza_auth_user', JSON.stringify(res.user));
          setUser(res.user);
        }
        return { success: true, user: res.user };
      }
      return { success: false, error: res.error || 'Invalid credentials.' };
    } catch (err) {
      return {
        success: false,
        error: err.message || 'Unable to sign in right now. Please verify your email and password.'
      };
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('oryenza_auth_user');
    localStorage.removeItem('oryenza_auth_token');
  };

  const adminLogout = () => {
    setAdminUser(null);
    localStorage.removeItem('oryenza_admin_user');
    localStorage.removeItem('oryenza_admin_token');
  };

  const updateProfile = async (updates) => {
    try {
      const res = await api.updateProfile(updates);
      if (res.success && res.user) {
        setUser(res.user);
        return res.user;
      }
    } catch (e) {
      console.warn('API profile update fallback:', e.message);
    }
    const updated = { ...user, ...updates };
    setUser(updated);
    return updated;
  };

  const uploadAvatar = async (file) => {
    const res = await api.uploadAvatar(file);
    if (res.success && res.user) {
      setUser(res.user);
      return res;
    }
    throw new Error(res.error || 'Could not upload profile photo.');
  };

  const uploadCover = async (file) => {
    const res = await api.uploadCover(file);
    if (res.success && res.user) {
      setUser(res.user);
      return res;
    }
    throw new Error(res.error || 'Could not upload background image.');
  };

  const changeEmail = async (newEmail, currentPassword) => {
    const res = await api.changeEmail(newEmail, currentPassword);
    if (res.success && res.user && res.token) {
      localStorage.setItem('oryenza_auth_token', res.token);
      localStorage.setItem('oryenza_auth_user', JSON.stringify(res.user));
      setUser(res.user);
      return res;
    }
    throw new Error(res.error || 'Could not update email address.');
  };

  const verifyChangeEmailOtp = async (otp) => {
    const res = await api.verifyChangeEmailOtp(otp);
    if (res.success && res.user && res.token) {
      localStorage.setItem('oryenza_auth_token', res.token);
      localStorage.setItem('oryenza_auth_user', JSON.stringify(res.user));
      setUser(res.user);
      return res;
    }
    throw new Error(res.error || 'Could not verify code.');
  };

  return (
    <AuthContext.Provider value={{ user, adminUser, login, logout, adminLogout, updateProfile, uploadAvatar, uploadCover, changeEmail, verifyChangeEmailOtp, csrfToken }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
