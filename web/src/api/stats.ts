import { apiClient } from './axios';
import type { DashboardStats, SingleResponse } from '../types/api';

export async function getStatsApi(): Promise<DashboardStats> {
  const res = await apiClient.get<SingleResponse<DashboardStats>>('/stats');
  return res.data.data;
}
