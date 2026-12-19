import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { initApiBaseUrl, registerUnauthorizedHandler } from '../api/client';
import {
  loginApi,
  logoutApi,
  refreshApi,
  registerApi,
  updateProfileApi,
} from '../api/endpoints';
import {
  clearTokens,
  getRefreshToken,
  setAccessToken,
  setRefreshToken,
} from '../lib/tokenStorage';
import type { AuthResponse, UserProfile } from '../types/api';

interface AuthContextValue {
  user: UserProfile | null;
  isInitializing: boolean;
  isAuthenticated: boolean;
  login: (input: { email: string; password: string }) => Promise<void>;
  register: (input: { name: string; email: string; password: string }) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (input: {
    name?: string;
    reminderTime?: string;
    remindersEnabled?: boolean;
  }) => Promise<UserProfile>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);

  const applySession = useCallback(
    async (auth: AuthResponse) => {
      setAccessToken(auth.accessToken);
      await setRefreshToken(auth.refreshToken);
      setUser(auth.user);
      qc.clear();
    },
    [qc],
  );

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      void clearTokens();
      setUser(null);
      qc.clear();
    });
    return () => registerUnauthorizedHandler(null);
  }, [qc]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await initApiBaseUrl();
        const storedRefresh = await getRefreshToken();
        if (!storedRefresh) {
          return;
        }
        const auth = await refreshApi();
        if (!active) return;
        setAccessToken(auth.accessToken);
        await setRefreshToken(auth.refreshToken);
        setUser(auth.user);
      } catch {
        if (!active) return;
        await clearTokens();
        setUser(null);
      } finally {
        if (active) setIsInitializing(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(
    async (input: { email: string; password: string }) => {
      const auth = await loginApi(input);
      await applySession(auth);
    },
    [applySession],
  );

  const register = useCallback(
    async (input: { name: string; email: string; password: string }) => {
      const auth = await registerApi(input);
      await applySession(auth);
    },
    [applySession],
  );

  const logout = useCallback(async () => {
    try {
      await logoutApi();
    } catch {
      // Ignore network failures during sign-out cleanup
    } finally {
      await clearTokens();
      setUser(null);
      qc.clear();
    }
  }, [qc]);

  const updateProfile = useCallback(
    async (input: { name?: string; reminderTime?: string; remindersEnabled?: boolean }) => {
      const res = await updateProfileApi(input);
      setUser(res.user);
      return res.user;
    },
    [],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isInitializing,
      isAuthenticated: Boolean(user),
      login,
      register,
      logout,
      updateProfile,
    }),
    [user, isInitializing, login, register, logout, updateProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth faqat AuthProvider ichida ishlatilishi kerak');
  }
  return ctx;
}
