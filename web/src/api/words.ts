import { apiClient } from './axios';
import type { PaginatedResponse, SingleResponse, WordItem } from '../types/api';

export interface ListWordsParams {
  q?: string;
  level?: number;
  due?: boolean;
  page?: number;
  limit?: number;
}

export interface CreateWordInput {
  term: string;
  translation: string;
  example: string;
}

export interface UpdateWordInput {
  term?: string;
  translation?: string;
  example?: string;
  level?: number;
}

export async function listWordsApi(
  deckId: number,
  params: ListWordsParams = {},
): Promise<PaginatedResponse<WordItem>> {
  const query: Record<string, string | number> = {};
  if (params.q) query.q = params.q;
  if (params.level !== undefined) query.level = params.level;
  if (params.due !== undefined) query.due = String(params.due);
  if (params.page !== undefined) query.page = params.page;
  if (params.limit !== undefined) query.limit = params.limit;

  const res = await apiClient.get<PaginatedResponse<WordItem>>(`/decks/${deckId}/words`, {
    params: query,
  });
  return res.data;
}

export async function createWordApi(deckId: number, input: CreateWordInput): Promise<WordItem> {
  const res = await apiClient.post<SingleResponse<WordItem>>(`/decks/${deckId}/words`, input);
  return res.data.data;
}

export async function bulkCreateWordsApi(
  deckId: number,
  words: CreateWordInput[],
): Promise<PaginatedResponse<WordItem>> {
  const res = await apiClient.post<PaginatedResponse<WordItem>>(`/decks/${deckId}/words/bulk`, {
    words,
  });
  return res.data;
}

export async function updateWordApi(wordId: number, input: UpdateWordInput): Promise<WordItem> {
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
