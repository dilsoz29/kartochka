import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Award, Flame, Layers, Target } from 'lucide-react';
import { getStatsApi } from '../api/stats';
import { EmptyState } from '../components/EmptyState';
import { ErrorState } from '../components/ErrorState';
import { CardGridSkeleton, PageHeaderSkeleton } from '../components/LoadingSkeleton';
import { extractApiError } from '../lib/errors';

export function StatsPage() {
  const statsQuery = useQuery({
    queryKey: ['stats'],
    queryFn: getStatsApi,
  });

  if (statsQuery.isLoading) {
    return (
      <div className="space-y-6">
        <PageHeaderSkeleton />
        <CardGridSkeleton count={3} />
      </div>
    );
  }

  if (statsQuery.isError || !statsQuery.data) {
    return (
      <ErrorState
        message={extractApiError(statsQuery.error).message}
        onRetry={() => void statsQuery.refetch()}
      />
    );
  }

  const stats = statsQuery.data;
  const maxLevelCount = Math.max(1, ...stats.levelDistribution.map((l) => l.count));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">Statistika</h1>
        <p className="mt-1 text-sm text-slate-600">
          Haftalik takrorlash faolligi, Leitner darajalari va to&apos;plamlar bo&apos;yicha natijalar
        </p>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Bugungi takrorlash</span>
            <Target className="h-4 w-4 text-blue-600" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900 tabular-nums">
            {stats.todayReviewed} / {stats.todayGoal}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">O&apos;quv seriyasi</span>
            <Flame className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900 tabular-nums">
            {stats.streak} kun
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">O&apos;zlashtirilgan (L4–5)</span>
            <Award className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900 tabular-nums">
            {stats.totalMastered} / {stats.totalWords}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">O&apos;rtacha aniqlik</span>
            <Layers className="h-4 w-4 text-violet-600" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900 tabular-nums">
            {stats.averageAccuracy}%
          </p>
        </div>
      </div>

      {/* Weekly Chart + Level Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Haftalik takrorlash diagrammasi
              </h2>
              <p className="text-xs text-slate-500">So&apos;nggi 7 kun (Asia/Tashkent)</p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-emerald-600" />
                Bildim
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-rose-500" />
                Bilmadim
              </span>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.weekly} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: '#f8fafc' }}
                  contentStyle={{
                    borderRadius: '12px',
                    borderColor: '#e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="known" name="Bildim" stackId="a" fill="#16a34a" radius={[0, 0, 4, 4]} />
                <Bar dataKey="unknown" name="Bilmadim" stackId="a" fill="#f43f5e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="font-display text-lg font-bold text-slate-900">
            Daraja taqsimoti (0–5)
          </h2>
          <p className="text-xs text-slate-500 mb-5">Leitner qutilari bo&apos;yicha so&apos;zlar</p>

          <div className="space-y-3.5">
            {stats.levelDistribution.map((item) => {
              const widthPct = Math.round((item.count / maxLevelCount) * 100);
              return (
                <div key={item.level} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">Daraja {item.level}</span>
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {item.count} ta
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${
                        item.level >= 4
                          ? 'bg-emerald-600'
                          : item.level >= 2
                            ? 'bg-blue-600'
                            : 'bg-amber-500'
                      }`}
                      style={{ width: `${item.count === 0 ? 0 : Math.max(6, widthPct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Per-deck mastery */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="font-display text-lg font-bold text-slate-900">
          To&apos;plamlar bo&apos;yicha o&apos;zlashtirish foizi
        </h2>

        {stats.decks.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title="Hozircha to'plamlar yo'q"
              description="Statistika ko'rish uchun kamida bitta faol to'plam yarating."
            />
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            {stats.decks.map((deck) => (
              <div key={deck.id} className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-3 w-3 rounded-sm shrink-0"
                      style={{ backgroundColor: deck.color }}
                    />
                    <Link
                      to={`/decks/${deck.id}`}
                      className="font-semibold text-slate-900 hover:text-blue-600"
                    >
                      {deck.title}
                    </Link>
                    <span className="text-xs text-slate-500">· {deck.category}</span>
                  </div>
                  <div className="text-xs font-medium text-slate-600 tabular-nums">
                    {deck.masteredCount} / {deck.wordCount} o&apos;zlashtirilgan ({deck.masteryPercent}%) ·
                    Aniqlik {deck.accuracy}%
                  </div>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${deck.masteryPercent}%`,
                      backgroundColor: deck.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
