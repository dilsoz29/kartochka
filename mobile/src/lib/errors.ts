import axios from 'axios';
import type { ApiErrorPayload } from '../types/api';

export function extractApiError(
  err: unknown,
  fallback = "Kutilmagan xatolik yuz berdi. Qayta urinib ko'ring.",
): string {
  if (axios.isAxiosError<ApiErrorPayload>(err)) {
    const status = err.response?.status;
    const payload = err.response?.data;
    if (payload?.error?.message) {
      return payload.error.message;
    }
    if (status === 429) {
      return "Juda ko'p so'rov yuborildi. Biroz kutib qayta urining.";
    }
    if (!err.response) {
      return "Server bilan aloqa o'rnatilmadi. Backend ishlayotganini va manzilni tekshiring.";
    }
    return fallback;
  }

  if (err instanceof Error && err.message) {
    return err.message;
  }

  return fallback;
}
