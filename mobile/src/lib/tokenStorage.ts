import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const REFRESH_TOKEN_KEY = 'kartochka_refresh_token';
const API_URL_KEY = 'kartochka_api_url';

let accessTokenMemory: string | null = null;
let refreshTokenMemory: string | null = null;

export function getAccessToken(): string | null {
  return accessTokenMemory;
}

export function setAccessToken(token: string | null): void {
  accessTokenMemory = token;
}

export async function getRefreshToken(): Promise<string | null> {
  if (refreshTokenMemory) return refreshTokenMemory;
  if (Platform.OS === 'web') return null;
  try {
    const stored = await SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
    refreshTokenMemory = stored;
    return stored;
  } catch {
    return null;
  }
}

export async function setRefreshToken(token: string | null): Promise<void> {
  refreshTokenMemory = token;
  if (Platform.OS === 'web') return;
  try {
    if (token) {
      await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, token);
    } else {
      await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
    }
  } catch {
    // Keep memory token as fallback if keychain is unavailable
  }
}

export async function clearTokens(): Promise<void> {
  accessTokenMemory = null;
  await setRefreshToken(null);
}

export async function getStoredApiUrl(): Promise<string | null> {
  if (Platform.OS === 'web') return null;
  try {
    return await SecureStore.getItemAsync(API_URL_KEY);
  } catch {
    return null;
  }
}

export async function setStoredApiUrl(url: string | null): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    if (url) {
      await SecureStore.setItemAsync(API_URL_KEY, url);
    } else {
      await SecureStore.deleteItemAsync(API_URL_KEY);
    }
  } catch {
    // Ignore storage errors if keychain is unavailable
  }
}
