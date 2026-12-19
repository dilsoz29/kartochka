import { apiClient, refreshSessionSingleFlight } from './axios';
import type { AuthResponse, MeResponse, SingleResponse, UserProfile } from '../types/api';

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput {
  email: string;
  name: string;
  password: string;
}

export interface UpdateProfileInput {
  name?: string;
  reminderTime?: string;
  remindersEnabled?: boolean;
}

export async function loginApi(input: LoginInput): Promise<AuthResponse> {
  const res = await apiClient.post<SingleResponse<AuthResponse>>('/auth/login', input);
  return res.data.data;
}

export async function registerApi(input: RegisterInput): Promise<AuthResponse> {
  const res = await apiClient.post<SingleResponse<AuthResponse>>('/auth/register', input);
  return res.data.data;
}

export async function refreshApi(): Promise<AuthResponse> {
  return refreshSessionSingleFlight();
}

export async function logoutApi(): Promise<void> {
  await apiClient.post('/auth/logout', {});
}

export async function getMeApi(): Promise<MeResponse> {
  const res = await apiClient.get<SingleResponse<MeResponse>>('/auth/me');
  return res.data.data;
}

export async function getSessionStatusApi(): Promise<{ hasSession: boolean }> {
  const res = await apiClient.get<SingleResponse<{ hasSession: boolean }>>('/auth/session');
  return res.data.data;
}

export async function updateProfileApi(input: UpdateProfileInput): Promise<{ user: UserProfile }> {
  const res = await apiClient.patch<SingleResponse<{ user: UserProfile }>>('/auth/profile', input);
  return res.data.data;
}
