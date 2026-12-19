import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { Platform } from 'react-native';
import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  getStoredApiUrl,
  setAccessToken,
  setRefreshToken,
  setStoredApiUrl,
} from '../lib/tokenStorage';
import type { AuthResponse, SingleResponse } from '../types/api';

interface RetriableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

export function normalizeApiUrl(raw: string): string {
  const cleaned = raw.trim().replace(/\/+$/, '');
  if (!cleaned) return '';
  return cleaned.endsWith('/api') ? cleaned : `${cleaned}/api`;
}

function getDefaultApiUrl(): string {
  const configured = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (configured) return normalizeApiUrl(configured);
  if (Platform.OS === 'android') return 'http://10.0.2.2:4000/api';
  return 'http://localhost:4000/api';
}

export let API_BASE_URL = getDefaultApiUrl();

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15_000,
  headers: {
    'Content-Type': 'application/json',
  },
});

const refreshClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15_000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export function getApiBaseUrl(): string {
  return API_BASE_URL;
}

export async function initApiBaseUrl(): Promise<string> {
  const stored = await getStoredApiUrl();
  if (stored) {
    const normalized = normalizeApiUrl(stored);
    if (normalized) {
      API_BASE_URL = normalized;
      apiClient.defaults.baseURL = normalized;
      refreshClient.defaults.baseURL = normalized;
    }
  }
  return API_BASE_URL;
}

export async function updateApiBaseUrl(rawUrl: string): Promise<string> {
  const normalized = normalizeApiUrl(rawUrl) || getDefaultApiUrl();
  API_BASE_URL = normalized;
  apiClient.defaults.baseURL = normalized;
  refreshClient.defaults.baseURL = normalized;
  await setStoredApiUrl(rawUrl.trim() ? normalized : null);
  return normalized;
}

let inFlightRefresh: Promise<AuthResponse> | null = null;
let unauthorizedHandler: (() => void) | null = null;

export function registerUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

export async function refreshSessionSingleFlight(): Promise<AuthResponse> {
  if (!inFlightRefresh) {
    inFlightRefresh = (async () => {
      const refreshToken = await getRefreshToken();
      if (!refreshToken) {
        throw new Error('Refresh token topilmadi');
      }
      const res = await refreshClient.post<SingleResponse<AuthResponse>>('/auth/refresh', {
        refreshToken,
      });
      const authData = res.data.data;
      setAccessToken(authData.accessToken);
      await setRefreshToken(authData.refreshToken);
      return authData;
    })().finally(() => {
      inFlightRefresh = null;
    });
  }
  return inFlightRefresh;
}

apiClient.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

const AUTH_SKIP_REFRESH_PATHS = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/logout'];

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetriableRequestConfig | undefined;
    const status = error.response?.status;
    const url = originalRequest?.url ?? '';

    const shouldSkipRefresh =
      !originalRequest ||
      originalRequest._retry ||
      AUTH_SKIP_REFRESH_PATHS.some((path) => url.includes(path));

    if (status === 401 && !shouldSkipRefresh) {
      originalRequest._retry = true;
      try {
        const refreshed = await refreshSessionSingleFlight();
        originalRequest.headers.Authorization = `Bearer ${refreshed.accessToken}`;
        return apiClient(originalRequest);
      } catch (refreshError) {
        await clearTokens();
        if (unauthorizedHandler) {
          unauthorizedHandler();
        }
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  },
);
