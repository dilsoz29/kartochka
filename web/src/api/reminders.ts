import { apiClient } from './axios';
import type { ReminderItem, RemindersListResponse, SingleResponse } from '../types/api';

export async function listRemindersApi(): Promise<RemindersListResponse> {
  const res = await apiClient.get<RemindersListResponse>('/reminders');
  return res.data;
}

export async function markReminderReadApi(id: number): Promise<ReminderItem> {
  const res = await apiClient.patch<SingleResponse<ReminderItem>>(`/reminders/${id}/read`);
  return res.data.data;
}
