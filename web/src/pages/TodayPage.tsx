import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Flame, Play, Plus } from 'lucide-react';
import { listDecksApi } from '../api/decks';
import { getStatsApi } from '../api/stats';
import { EmptyState } from '../components/EmptyState';
import { ErrorState } from '../components/ErrorState';
import { CardGridSkeleton, PageHeaderSkeleton } from '../components/LoadingSkeleton';
import { formatTashkentDate, getTashkentToday } from '../lib/date';
import { extractApiError } from '../lib/errors';

export function TodayPage() {
  const todayStr = getTashkentToday();

  const statsQuery = useQuery({
    queryKey: ['stats'],
    queryFn: getStatsApi,
  });

  const decksQuery = useQuery({
    queryKey: ['decks', { archived: false }],
    queryFn: () => listDecksApi({ archived: false, limit: 100 }),
  });

  if (statsQuery.isLoading || decksQuery.isLoading) {
    return (
      <div className="space-y-6">
        <PageHeaderSkeleton />
        <CardGridSkeleton count={3} />
      </div>
    );
  }

  if (statsQuery.isError || decksQuery.isError) {
    const err = statsQuery.error ?? decksQuery.error;
    return (
      <ErrorState
        message={extractApiError(err).message}
        onRetry={() => {
          void statsQuery.refetch();
          void decksQuery.refetch();
        }}
      />
    );
  }

  const stats = statsQuery.data;
  const decks = decksQuery.data?.data ?? [];
  const todayReviewed = stats?.todayReviewed ?? 0;
  const todayGoal = stats?.todayGoal ?? 15;
  const streak = stats?.streak ?? 0;
  const totalDue = stats?.totalDue ?? 0;
  const progressPercent = Math.min(100, Math.round((todayReviewed / Math.max(todayGoal, 1)) * 100));

  return (
    <div className="space-y-6">
      {/* Today Progress + Study Streak Banner */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              {formatTashkentDate(todayStr)} · Toshkent vaqti
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold text-slate-900">
              Bugungi takrorlash rejasi
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Bugun navbatda{' '}
              <strong className="font-semibold text-slate-900 tabular-nums">{totalDue} ta</strong>{' '}
              so&apos;z kutmoqda.
            </p>
          </div>

          <div className="flex items-center gap-3 self-start sm:self-center">
            <div className="flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5">
              <Flame className="h-5 w-5 text-amber-600" />
              <div>
                <p className="text-xs font-medium text-amber-800">O&apos;quv seriyasi</p>
                <p className="text-base font-bold text-amber-950 tabular-nums">{streak} kun</p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-slate-700">Bugungi natija</span>
            <span className="font-semibold text-slate-900 tabular-nums">
              {todayReviewed} / {todayGoal} ta so&apos;z ({progressPercent}%)
            </span>
          </div>
          <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-blue-600 transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </section>

      {/* Decks Section Header */}
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-display text-lg font-bold text-slate-900">
          Faol to&apos;plamlar ({decks.length})
        </h2>
        <Link
          to="/decks/new"
          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-blue-700 whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          Yangi to&apos;plam
        </Link>
      </div>

      {decks.length === 0 ? (
        <EmptyState
          title="Hozircha faol to'plamlar yo'q"
          description="Birinchi so'zlar to'plamini yarating va Leitner tizimida takrorlashni boshlang."
          action={
            <Link
              to="/decks/new"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" />
              To&apos;plam yaratish
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {decks.map((deck) => (
            <article
              key={deck.id}
              className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white transition-shadow hover:shadow-md"
            >
              <div>
                <div className="h-1.5 w-full" style={{ backgroundColor: deck.color }} />
                <div className="p-5">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="font-medium text-slate-600">{deck.category}</span>
                    <span className="tabular-nums">Maqsad: {deck.dailyGoal} ta/kun</span>
                  </div>

                  <Link
                    to={`/decks/${deck.id}`}
                    className="mt-2 block font-display text-lg font-bold text-slate-900 hover:text-blue-600"
                  >
                    {deck.title}
                  </Link>

                  <p className="mt-1 line-clamp-2 text-sm text-slate-600 min-h-[2.5rem]">
                    {deck.description || "Tavsif kiritilmagan"}
                  </p>

                  <div className="mt-4 rounded-xl bg-slate-50 px-3.5 py-2.5 flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-700">
                      Bugun takrorlash:{' '}
                      <strong className="font-bold text-slate-900 tabular-nums">
                        {deck.dueCount} ta
                      </strong>
                    </span>
                    <span className="text-xs font-medium text-slate-500 tabular-nums">
                      Aniqlik: {deck.accuracy}%
                    </span>
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-100 px-5 py-3.5 flex items-center justify-between gap-3">
                <Link
                  to={`/decks/${deck.id}`}
                  className="inline-flex items-center gap-1 text-sm font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap"
                >
                  <span>So&apos;zlar ({deck.wordCount})</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>

                <Link
                  to={`/decks/${deck.id}/study`}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold whitespace-nowrap ${
                    deck.dueCount > 0
                      ? 'bg-blue-600 text-white hover:bg-blue-700'
                      : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Boshlash
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
