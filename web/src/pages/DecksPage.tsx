import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Archive, ArchiveRestore, Edit3, Play, Plus, Search, Trash2 } from 'lucide-react';
import { archiveDeckApi, deleteDeckApi, listDecksApi } from '../api/decks';
import { ConfirmModal } from '../components/ConfirmModal';
import { EmptyState } from '../components/EmptyState';
import { ErrorState } from '../components/ErrorState';
import { CardGridSkeleton } from '../components/LoadingSkeleton';
import { useDebounce } from '../hooks/useDebounce';
import { extractApiError } from '../lib/errors';
import { DECK_CATEGORIES, type DeckWithStats } from '../types/api';

export function DecksPage() {
  const qc = useQueryClient();
  const [searchInput, setSearchInput] = useState('');
  const debouncedQuery = useDebounce(searchInput, 300);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [deckToDelete, setDeckToDelete] = useState<DeckWithStats | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const decksQuery = useQuery({
    queryKey: [
      'decks',
      { q: debouncedQuery, category: selectedCategory, archived: showArchived },
    ],
    queryFn: () =>
      listDecksApi({
        q: debouncedQuery || undefined,
        category: selectedCategory || undefined,
        archived: showArchived,
        limit: 100,
      }),
  });

  const archiveMutation = useMutation({
    mutationFn: ({ id, isArchived }: { id: number; isArchived: boolean }) =>
      archiveDeckApi(id, isArchived),
    onSuccess: () => {
      setActionError(null);
      void qc.invalidateQueries({ queryKey: ['decks'] });
      void qc.invalidateQueries({ queryKey: ['stats'] });
    },
    onError: (err) => {
      setActionError(extractApiError(err).message);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteDeckApi(id),
    onSuccess: () => {
      setDeckToDelete(null);
      setActionError(null);
      void qc.invalidateQueries({ queryKey: ['decks'] });
      void qc.invalidateQueries({ queryKey: ['stats'] });
    },
    onError: (err) => {
      setActionError(extractApiError(err).message);
    },
  });

  const decks = decksQuery.data?.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">To&apos;plamlar</h1>
          <p className="mt-1 text-sm text-slate-600">
            Barcha so&apos;z to&apos;plamlaringizni qidiring, tahrirlang yoki arxivlang
          </p>
        </div>
        <Link
          to="/decks/new"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          Yangi to&apos;plam
        </Link>
      </div>

      {/* Filters Toolbar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="To'plam nomi bo'yicha qidirish..."
              aria-label="To'plam qidirish"
              className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              aria-label="Kategoriya bo'yicha filtr"
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-600"
            >
              <option value="">Barcha kategoriyalar</option>
              {DECK_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setShowArchived(false)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
                  !showArchived
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Faol
              </button>
              <button
                type="button"
                onClick={() => setShowArchived(true)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
                  showArchived
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Arxivlangan
              </button>
            </div>
          </div>
        </div>
      </div>

      {actionError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {actionError}
        </div>
      )}

      {decksQuery.isLoading ? (
        <CardGridSkeleton count={6} />
      ) : decksQuery.isError ? (
        <ErrorState
          message={extractApiError(decksQuery.error).message}
          onRetry={() => void decksQuery.refetch()}
        />
      ) : decks.length === 0 ? (
        <EmptyState
          title={
            showArchived
              ? "Arxivlangan to'plamlar topilmadi"
              : "Mos to'plamlar topilmadi"
          }
          description={
            showArchived
              ? "Arxivga o'tkazilgan to'plamlar shu yerda ko'rinadi."
              : "Qidiruv so'rovini o'zgartiring yoki yangi to'plam yarating."
          }
          action={
            !showArchived ? (
              <Link
                to="/decks/new"
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
              >
                <Plus className="h-4 w-4" />
                Yangi to&apos;plam
              </Link>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {decks.map((deck) => (
            <article
              key={deck.id}
              className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white"
            >
              <div>
                <div className="h-1.5 w-full" style={{ backgroundColor: deck.color }} />
                <div className="p-5">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="font-medium text-slate-600">{deck.category}</span>
                    <span className="tabular-nums">Eslatma: {deck.reminderTime}</span>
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

                  <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-center">
                    <div>
                      <p className="text-xs text-slate-500">So&apos;zlar</p>
                      <p className="text-sm font-bold text-slate-900 tabular-nums">
                        {deck.wordCount}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Navbatda</p>
                      <p className="text-sm font-bold text-blue-700 tabular-nums">
                        {deck.dueCount}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Aniqlik</p>
                      <p className="text-sm font-bold text-emerald-700 tabular-nums">
                        {deck.accuracy}%
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1">
                  <Link
                    to={`/decks/${deck.id}/edit`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-white hover:text-slate-900"
                    title="Tahrirlash"
                    aria-label={`${deck.title} tahrirlash`}
                  >
                    <Edit3 className="h-4 w-4" />
                  </Link>
                  <button
                    type="button"
                    disabled={archiveMutation.isPending}
                    onClick={() =>
                      archiveMutation.mutate({ id: deck.id, isArchived: !deck.isArchived })
                    }
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-white hover:text-slate-900 disabled:opacity-50"
                    title={deck.isArchived ? 'Arxivdan chiqarish' : 'Arxivlash'}
                    aria-label={
                      deck.isArchived
                        ? `${deck.title} arxivdan chiqarish`
                        : `${deck.title} arxivlash`
                    }
                  >
                    {deck.isArchived ? (
                      <ArchiveRestore className="h-4 w-4" />
                    ) : (
                      <Archive className="h-4 w-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeckToDelete(deck)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-rose-50 hover:text-rose-600"
                    title="O'chirish"
                    aria-label={`${deck.title} o'chirish`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    to={`/decks/${deck.id}`}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                  >
                    So&apos;zlar
                  </Link>
                  <Link
                    to={`/decks/${deck.id}/study`}
                    className="inline-flex items-center gap-1 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 whitespace-nowrap"
                  >
                    <Play className="h-3 w-3 fill-current" />
                    Takrorlash
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deckToDelete)}
        title="To'plamni o'chirish"
        description={`"${deckToDelete?.title ?? ''}" to'plamini va undagi barcha so'zlarni o'chirmoqchimisiz? Bu amalni ortga qaytarib bo'lmaydi.`}
        confirmLabel="Ha, o'chirish"
        isPending={deleteMutation.isPending}
        onConfirm={() => {
          if (deckToDelete) {
            deleteMutation.mutate(deckToDelete.id);
          }
        }}
        onCancel={() => setDeckToDelete(null)}
      />
    </div>
  );
}
