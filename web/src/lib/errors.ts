import axios from 'axios';
import type { ApiErrorDetail, ApiErrorPayload } from '../types/api';

export interface ParsedApiError {
  code: string;
  message: string;
  details: ApiErrorDetail[];
  status?: number;
}

export function extractApiError(
  err: unknown,
  fallback = "Kutilmagan xatolik yuz berdi. Qayta urinib ko'ring.",
): ParsedApiError {
  if (axios.isAxiosError<ApiErrorPayload>(err)) {
    const status = err.response?.status;
    const payload = err.response?.data;
    if (payload?.error?.message) {
      return {
        code: payload.error.code || 'INTERNAL',
        message: payload.error.message,
        details: payload.error.details ?? [],
        status,
      };
    }
    if (status === 429) {
      return {
        code: 'RATE_LIMITED',
        message: "Juda ko'p so'rov yuborildi. Biroz kutib qayta urining.",
        details: [],
        status,
      };
    }
    if (!err.response) {
      return {
        code: 'NETWORK_ERROR',
        message: "Server bilan aloqa o'rnatilmadi. Internetni tekshiring.",
        details: [],
      };
    }
    return {
      code: 'INTERNAL',
      message: fallback,
      details: [],
      status,
    };
  }

  if (err instanceof Error && err.message) {
    return {
      code: 'INTERNAL',
      message: err.message,
      details: [],
    };
  }

  return {
    code: 'INTERNAL',
    message: fallback,
    details: [],
  };
}
