import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { clearAccessToken, getAccessToken, setAccessToken } from '../lib/authMemory';
import type { AuthResponse, SingleResponse } from '../types/api';

interface RetriableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

function resolveApiBaseUrl(): string {
  const explicitUrl = import.meta.env.VITE_API_URL?.trim();
  if (explicitUrl) {
    return explicitUrl.replace(/\/+$/, '');
  }
  const apiHost = import.meta.env.VITE_API_HOST?.trim();
  if (apiHost) {
    const cleanHost = apiHost.replace(/^https?:\/\//, '').replace(/\/+$/, '');
    const publicHost = cleanHost.includes('.') ? cleanHost : `${cleanHost}.onrender.com`;
    return `https://${publicHost}/api`;
  }
  return '/api';
}

const API_BASE_URL = resolveApiBaseUrl();

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'X-Requested-With': 'XMLHttpRequest',
  },
});

const refreshClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'X-Requested-With': 'XMLHttpRequest',
  },
});

let inFlightRefresh: Promise<AuthResponse> | null = null;
let unauthorizedHandler: (() => void) | null = null;

export function registerUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

export async function refreshSessionSingleFlight(): Promise<AuthResponse> {
  if (!inFlightRefresh) {
    inFlightRefresh = refreshClient
      .post<SingleResponse<AuthResponse>>('/auth/refresh', {})
      .then((res) => {
        const authData = res.data.data;
        setAccessToken(authData.accessToken);
        return authData;
      })
      .finally(() => {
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
        clearAccessToken();
        if (unauthorizedHandler) {
          unauthorizedHandler();
        }
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  },
);
