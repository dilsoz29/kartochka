import { apiClient } from './axios';
import type { DeckWithStats, PaginatedResponse, SingleResponse } from '../types/api';

export interface ListDecksParams {
  q?: string;
  category?: string;
  archived?: boolean;
  page?: number;
  limit?: number;
}

export interface CreateDeckInput {
  title: string;
  description: string;
  category: string;
  color: string;
  dailyGoal: number;
  reminderTime: string;
}

export type UpdateDeckInput = Partial<CreateDeckInput> & { isArchived?: boolean };

export async function listDecksApi(
  params: ListDecksParams = {},
): Promise<PaginatedResponse<DeckWithStats>> {
  const query: Record<string, string | number> = {};
  if (params.q) query.q = params.q;
  if (params.category) query.category = params.category;
  if (params.archived !== undefined) query.archived = String(params.archived);
  if (params.page !== undefined) query.page = params.page;
  if (params.limit !== undefined) query.limit = params.limit;

  const res = await apiClient.get<PaginatedResponse<DeckWithStats>>('/decks', { params: query });
  return res.data;
}

export async function getDeckApi(id: number): Promise<DeckWithStats> {
  const res = await apiClient.get<SingleResponse<DeckWithStats>>(`/decks/${id}`);
  return res.data.data;
}

export async function createDeckApi(input: CreateDeckInput): Promise<DeckWithStats> {
  const res = await apiClient.post<SingleResponse<DeckWithStats>>('/decks', input);
  return res.data.data;
}

export async function updateDeckApi(id: number, input: UpdateDeckInput): Promise<DeckWithStats> {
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
