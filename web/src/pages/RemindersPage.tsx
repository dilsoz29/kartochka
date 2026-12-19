import { Link } from 'react-router-dom';
import { Bell, Check, CheckCircle2 } from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { ErrorState } from '../components/ErrorState';
import { TableSkeleton } from '../components/LoadingSkeleton';
import { useMarkReminderRead, useReminders } from '../hooks/useReminders';
import { formatTashkentDate } from '../lib/date';
import { extractApiError } from '../lib/errors';

export function RemindersPage() {
  const remindersQuery = useReminders();
  const markReadMutation = useMarkReminderRead();

  if (remindersQuery.isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 rounded bg-slate-200 animate-pulse" />
        <TableSkeleton rows={4} />
      </div>
    );
  }

  if (remindersQuery.isError) {
    return (
      <ErrorState
        message={extractApiError(remindersQuery.error).message}
        onRetry={() => void remindersQuery.refetch()}
      />
    );
  }

  const reminders = remindersQuery.data?.data ?? [];
  const unreadCount = remindersQuery.data?.meta.unreadCount ?? 0;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Eslatmalar</h1>
          <p className="mt-1 text-sm text-slate-600">
            Kunlik takrorlash eslatmalari va bildirishnomalar
          </p>
        </div>
        <span className="text-sm font-medium text-slate-700 tabular-nums">
          O&apos;qilmaganlar: <strong>{unreadCount}</strong> ta
        </span>
      </div>

      {reminders.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-5 w-5" />}
          title="Eslatmalar yo'q"
          description="Bugun takrorlash navbati paydo bo'lganda yoki eslatma vaqti kelganda xabarlar shu yerda ko'rinadi."
        />
      ) : (
        <div className="space-y-3">
          {reminders.map((item) => (
            <article
              key={item.id}
              className={`rounded-2xl border p-5 transition-colors ${
                item.isRead
                  ? 'border-slate-200 bg-white'
                  : 'border-blue-200 bg-blue-50/40'
              }`}
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    {!item.isRead && (
                      <span className="h-2 w-2 rounded-full bg-blue-600 shrink-0" />
                    )}
                    <h2 className="font-semibold text-slate-900">{item.title}</h2>
                  </div>
                  <p className="text-sm text-slate-600">{item.message}</p>
                  <p className="text-xs text-slate-400 tabular-nums">
                    Sana: {formatTashkentDate(item.dueDate)}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {item.deckId && (
                    <Link
                      to={`/decks/${item.deckId}/study`}
                      className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                    >
                      Takrorlash
                    </Link>
                  )}

                  {item.isRead ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 whitespace-nowrap">
                      <CheckCircle2 className="h-4 w-4" />
                      O&apos;qilgan
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={markReadMutation.isPending}
                      onClick={() => markReadMutation.mutate(item.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap"
                    >
                      <Check className="h-3.5 w-3.5" />
                      O&apos;qilgan deb belgilash
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
