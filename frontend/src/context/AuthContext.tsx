import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi, getStoredToken, profileApi, setStoredToken } from '../services/api';
import type { FullProfile } from '../types/auth';

interface AuthContextValue {
  profile: FullProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  refreshProfile: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: {
    email: string;
    full_name: string;
    password: string;
    phone?: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [profile, setProfile] = useState<FullProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const refreshProfile = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setProfile(null);
      setIsLoading(false);
      return;
    }

    try {
      const data = await profileApi.getFullProfile();
      setProfile(data);
    } catch {
      setStoredToken(null);
      setProfile(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  const login = async (email: string, password: string) => {
    const res = await authApi.login({ email, password });
    setStoredToken(res.access_token);
    await refreshProfile();
  };

  const register = async (payload: {
    email: string;
    full_name: string;
    password: string;
    phone?: string;
  }) => {
    const res = await authApi.register(payload);
    setStoredToken(res.access_token);
    await refreshProfile();
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch {
      // Proceed with local token cleanup regardless
    } finally {
      setStoredToken(null);
      setProfile(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        profile,
        isAuthenticated: Boolean(profile),
        isLoading,
        refreshProfile,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
