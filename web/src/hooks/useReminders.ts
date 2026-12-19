import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { listRemindersApi, markReminderReadApi } from '../api/reminders';
import { useAuth } from './useAuth';

export const REMINDERS_QUERY_KEY = ['reminders'] as const;

export function useReminders() {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: REMINDERS_QUERY_KEY,
    queryFn: listRemindersApi,
    enabled: isAuthenticated,
  });
}

export function useMarkReminderRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => markReminderReadApi(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: REMINDERS_QUERY_KEY });
    },
  });
}
