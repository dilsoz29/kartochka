import { apiClient, refreshSessionSingleFlight } from './client';
import { getRefreshToken } from '../lib/tokenStorage';
import type {
  AuthResponse,
  DashboardStats,
  DeckWithStats,
  MeResponse,
  PaginatedResponse,
  ReminderItem,
  RemindersListResponse,
  SingleResponse,
  UserProfile,
  WordItem,
} from '../types/api';

// Auth
export async function loginApi(input: { email: string; password: string }): Promise<AuthResponse> {
  const res = await apiClient.post<SingleResponse<AuthResponse>>('/auth/login', input);
  return res.data.data;
}

export async function registerApi(input: {
  name: string;
  email: string;
  password: string;
}): Promise<AuthResponse> {
  const res = await apiClient.post<SingleResponse<AuthResponse>>('/auth/register', input);
  return res.data.data;
}

export async function refreshApi(): Promise<AuthResponse> {
  return refreshSessionSingleFlight();
}

export async function logoutApi(): Promise<void> {
  const refreshToken = await getRefreshToken();
  await apiClient.post('/auth/logout', refreshToken ? { refreshToken } : {});
}

export async function getMeApi(): Promise<MeResponse> {
  const res = await apiClient.get<SingleResponse<MeResponse>>('/auth/me');
  return res.data.data;
}

export async function updateProfileApi(input: {
  name?: string;
  reminderTime?: string;
  remindersEnabled?: boolean;
}): Promise<{ user: UserProfile }> {
  const res = await apiClient.patch<SingleResponse<{ user: UserProfile }>>('/auth/profile', input);
  return res.data.data;
}

// Decks
export async function listDecksApi(
  params: { q?: string; category?: string; archived?: boolean; limit?: number } = {},
): Promise<PaginatedResponse<DeckWithStats>> {
  const query: Record<string, string | number> = {};
  if (params.q) query.q = params.q;
  if (params.category) query.category = params.category;
  if (params.archived !== undefined) query.archived = String(params.archived);
  if (params.limit !== undefined) query.limit = params.limit;
  const res = await apiClient.get<PaginatedResponse<DeckWithStats>>('/decks', { params: query });
  return res.data;
}

export async function getDeckApi(id: number): Promise<DeckWithStats> {
  const res = await apiClient.get<SingleResponse<DeckWithStats>>(`/decks/${id}`);
  return res.data.data;
}

export async function createDeckApi(input: {
  title: string;
  description: string;
  category: string;
  color: string;
  dailyGoal: number;
  reminderTime: string;
}): Promise<DeckWithStats> {
  const res = await apiClient.post<SingleResponse<DeckWithStats>>('/decks', input);
  return res.data.data;
}

export async function updateDeckApi(
  id: number,
  input: Partial<{
    title: string;
    description: string;
    category: string;
    color: string;
    dailyGoal: number;
    reminderTime: string;
    isArchived: boolean;
  }>,
): Promise<DeckWithStats> {
  const res = await apiClient.put<SingleResponse<DeckWithStats>>(`/decks/${id}`, input);
  return res.data.data;
}

export async function archiveDeckApi(id: number, isArchived: boolean): Promise<DeckWithStats> {
  const res = await apiClient.patch<SingleResponse<DeckWithStats>>(`/decks/${id}/archive`, {
    isArchived,
  });
  return res.data.data;
}

export async function deleteDeckApi(id: number): Promise<void> {
  await apiClient.delete(`/decks/${id}`);
}

// Words
export async function listWordsApi(
  deckId: number,
  params: { q?: string; due?: boolean; limit?: number } = {},
): Promise<PaginatedResponse<WordItem>> {
  const query: Record<string, string | number> = {};
  if (params.q) query.q = params.q;
  if (params.due !== undefined) query.due = String(params.due);
  if (params.limit !== undefined) query.limit = params.limit;
  const res = await apiClient.get<PaginatedResponse<WordItem>>(`/decks/${deckId}/words`, {
    params: query,
  });
  return res.data;
}

export async function createWordApi(
  deckId: number,
  input: { term: string; translation: string; example: string },
): Promise<WordItem> {
  const res = await apiClient.post<SingleResponse<WordItem>>(`/decks/${deckId}/words`, input);
  return res.data.data;
}

export async function updateWordApi(
  wordId: number,
  input: { term?: string; translation?: string; example?: string },
): Promise<WordItem> {
  const res = await apiClient.put<SingleResponse<WordItem>>(`/words/${wordId}`, input);
  return res.data.data;
}

export async function deleteWordApi(wordId: number): Promise<void> {
  await apiClient.delete(`/words/${wordId}`);
}

export async function reviewWordApi(
  wordId: number,
  result: 'known' | 'unknown',
): Promise<WordItem> {
  const res = await apiClient.post<SingleResponse<WordItem>>(`/words/${wordId}/review`, {
    result,
  });
  return res.data.data;
}

// Stats & Reminders
export async function getStatsApi(): Promise<DashboardStats> {
  const res = await apiClient.get<SingleResponse<DashboardStats>>('/stats');
  return res.data.data;
}

export async function listRemindersApi(): Promise<RemindersListResponse> {
  const res = await apiClient.get<RemindersListResponse>('/reminders');
  return res.data;
}

export async function markReminderReadApi(id: number): Promise<ReminderItem> {
  const res = await apiClient.patch<SingleResponse<ReminderItem>>(`/reminders/${id}/read`);
  return res.data.data;
}
