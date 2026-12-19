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
import {
  getSessionStatusApi,
  loginApi,
  logoutApi,
  refreshApi,
  registerApi,
  updateProfileApi,
  type LoginInput,
  type RegisterInput,
  type UpdateProfileInput,
} from '../api/auth';
import { registerUnauthorizedHandler } from '../api/axios';
import { clearAccessToken, setAccessToken } from '../lib/authMemory';
import type { AuthResponse, UserProfile } from '../types/api';

interface AuthContextValue {
  user: UserProfile | null;
  isInitializing: boolean;
  isAuthenticated: boolean;
  login: (input: LoginInput) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (input: UpdateProfileInput) => Promise<UserProfile>;
  setUser: (user: UserProfile | null) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);

  const applyAuthSession = useCallback(
    (auth: AuthResponse) => {
      setAccessToken(auth.accessToken);
      setUser(auth.user);
      qc.clear();
    },
    [qc],
  );

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      clearAccessToken();
      setUser(null);
      qc.clear();
    });
    return () => {
      registerUnauthorizedHandler(null);
    };
  }, [qc]);

  useEffect(() => {
    let active = true;
    getSessionStatusApi()
      .then((status) => {
        if (!active || !status.hasSession) {
          return null;
        }
        return refreshApi();
      })
      .then((auth) => {
        if (!active) return;
        if (auth) {
          setAccessToken(auth.accessToken);
          setUser(auth.user);
        } else {
          clearAccessToken();
          setUser(null);
        }
      })
      .catch(() => {
        if (!active) return;
        clearAccessToken();
        setUser(null);
      })
      .finally(() => {
        if (active) {
          setIsInitializing(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(
    async (input: LoginInput) => {
      const auth = await loginApi(input);
      applyAuthSession(auth);
    },
    [applyAuthSession],
  );

  const register = useCallback(
    async (input: RegisterInput) => {
      const auth = await registerApi(input);
      applyAuthSession(auth);
    },
    [applyAuthSession],
  );

  const logout = useCallback(async () => {
    try {
      await logoutApi();
    } catch {
      // Ignore network errors during logout cleanup
    } finally {
      clearAccessToken();
      setUser(null);
      qc.clear();
    }
  }, [qc]);

  const updateProfile = useCallback(async (input: UpdateProfileInput) => {
    const res = await updateProfileApi(input);
    setUser(res.user);
    return res.user;
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isInitializing,
      isAuthenticated: Boolean(user),
      login,
      register,
      logout,
      updateProfile,
      setUser,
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
