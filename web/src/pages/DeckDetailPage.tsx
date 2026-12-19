import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Edit3,
  FilePlus2,
  Play,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { getDeckApi } from '../api/decks';
import {
  bulkCreateWordsApi,
  createWordApi,
  deleteWordApi,
  listWordsApi,
  updateWordApi,
  type CreateWordInput,
} from '../api/words';
import { BulkWordModal } from '../components/BulkWordModal';
import { ConfirmModal } from '../components/ConfirmModal';
import { EmptyState } from '../components/EmptyState';
import { ErrorState } from '../components/ErrorState';
import { PageHeaderSkeleton, TableSkeleton } from '../components/LoadingSkeleton';
import { WordFormModal } from '../components/WordFormModal';
import { useDebounce } from '../hooks/useDebounce';
import { formatTashkentDate, isDueTodayOrPast } from '../lib/date';
import { extractApiError } from '../lib/errors';
import type { WordFormValues } from '../lib/validators';
import type { WordItem } from '../types/api';

const PAGE_LIMIT = 12;

export function DeckDetailPage() {
  const { id } = useParams<{ id: string }>();
  const deckId = Number(id);
  const qc = useQueryClient();

  const [searchInput, setSearchInput] = useState('');
  const debouncedQ = useDebounce(searchInput, 300);
  const [levelFilter, setLevelFilter] = useState<string>('');
  const [dueOnly, setDueOnly] = useState(false);
  const [page, setPage] = useState(1);

  const [wordModalOpen, setWordModalOpen] = useState(false);
  const [editingWord, setEditingWord] = useState<WordItem | null>(null);
  const [wordFormError, setWordFormError] = useState<string | null>(null);

  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [bulkFormError, setBulkFormError] = useState<string | null>(null);

  const [wordToDelete, setWordToDelete] = useState<WordItem | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const validDeckId = Number.isFinite(deckId) && deckId > 0;

  const deckQuery = useQuery({
    queryKey: ['deck', deckId],
    queryFn: () => getDeckApi(deckId),
    enabled: validDeckId,
  });

  const wordsQuery = useQuery({
    queryKey: [
      'words',
      deckId,
      { q: debouncedQ, level: levelFilter, due: dueOnly, page, limit: PAGE_LIMIT },
    ],
    queryFn: () =>
      listWordsApi(deckId, {
        q: debouncedQ || undefined,
        level: levelFilter !== '' ? Number(levelFilter) : undefined,
        due: dueOnly ? true : undefined,
        page,
        limit: PAGE_LIMIT,
      }),
    enabled: validDeckId,
  });

  const invalidateDeckAndWords = () => {
    void qc.invalidateQueries({ queryKey: ['deck', deckId] });
    void qc.invalidateQueries({ queryKey: ['words', deckId] });
    void qc.invalidateQueries({ queryKey: ['decks'] });
    void qc.invalidateQueries({ queryKey: ['stats'] });
  };

  const saveWordMutation = useMutation({
    mutationFn: (values: WordFormValues) =>
      editingWord
        ? updateWordApi(editingWord.id, values)
        : createWordApi(deckId, values),
    onSuccess: () => {
      setWordModalOpen(false);
      setEditingWord(null);
      setWordFormError(null);
      invalidateDeckAndWords();
    },
    onError: (err) => {
      setWordFormError(extractApiError(err).message);
    },
  });

  const bulkMutation = useMutation({
    mutationFn: (words: CreateWordInput[]) => bulkCreateWordsApi(deckId, words),
    onSuccess: () => {
      setBulkModalOpen(false);
      setBulkFormError(null);
      setPage(1);
      invalidateDeckAndWords();
    },
    onError: (err) => {
      setBulkFormError(extractApiError(err).message);
    },
  });

  const deleteWordMutation = useMutation({
    mutationFn: (wordId: number) => deleteWordApi(wordId),
    onSuccess: () => {
      setWordToDelete(null);
      setDeleteError(null);
      invalidateDeckAndWords();
    },
    onError: (err) => {
      setWordToDelete(null);
      setDeleteError(extractApiError(err).message);
    },
  });

  if (!validDeckId) {
    return <ErrorState message="To'plam identifikatori noto'g'ri." />;
  }

  if (deckQuery.isLoading) {
    return (
      <div className="space-y-6">
        <PageHeaderSkeleton />
        <TableSkeleton rows={6} />
      </div>
    );
  }

  if (deckQuery.isError || !deckQuery.data) {
    return (
      <ErrorState
        message={extractApiError(deckQuery.error).message}
        onRetry={() => void deckQuery.refetch()}
      />
    );
  }

  const deck = deckQuery.data;
  const words = wordsQuery.data?.data ?? [];
  const totalWords = wordsQuery.data?.meta.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalWords / PAGE_LIMIT));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Link
          to="/decks"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
        >
          <ArrowLeft className="h-4 w-4" />
          To&apos;plamlarga qaytish
        </Link>

        <Link
          to={`/decks/${deck.id}/edit`}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
        >
          <Edit3 className="h-4 w-4" />
          To&apos;plamni tahrirlash
        </Link>
      </div>

      {/* Deck Summary Header */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="h-1.5 w-full" style={{ backgroundColor: deck.color }} />
        <div className="p-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="font-semibold text-slate-700">{deck.category}</span>
                <span>·</span>
                <span className="tabular-nums">Kunlik maqsad: {deck.dailyGoal} ta</span>
                <span>·</span>
                <span className="tabular-nums">Eslatma: {deck.reminderTime}</span>
              </div>
              <h1 className="mt-1.5 font-display text-2xl font-bold text-slate-900">
                {deck.title}
              </h1>
              {deck.description && (
                <p className="mt-1 text-sm text-slate-600 max-w-2xl">{deck.description}</p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setEditingWord(null);
                  setWordFormError(null);
                  setWordModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                So&apos;z qo&apos;shish
              </button>

              <button
                type="button"
                onClick={() => {
                  setBulkFormError(null);
                  setBulkModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                <FilePlus2 className="h-4 w-4" />
                Ommaviy qo&apos;shish
              </button>

              <Link
                to={`/decks/${deck.id}/study`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 whitespace-nowrap"
              >
                <Play className="h-4 w-4 fill-current" />
                Takrorlash ({deck.dueCount})
              </Link>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3 border-t border-slate-100 pt-5">
            <div className="rounded-xl bg-slate-50 px-4 py-3">
              <p className="text-xs text-slate-500">Jami so&apos;zlar</p>
              <p className="mt-0.5 text-xl font-bold text-slate-900 tabular-nums">
                {deck.wordCount}
              </p>
            </div>
            <div className="rounded-xl bg-blue-50/70 px-4 py-3">
              <p className="text-xs text-blue-700">Bugun navbatda</p>
              <p className="mt-0.5 text-xl font-bold text-blue-800 tabular-nums">
                {deck.dueCount}
              </p>
            </div>
            <div className="rounded-xl bg-emerald-50/70 px-4 py-3">
              <p className="text-xs text-emerald-700">O&apos;zlashtirilgan (L4–5)</p>
              <p className="mt-0.5 text-xl font-bold text-emerald-800 tabular-nums">
                {deck.masteredCount}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 px-4 py-3">
              <p className="text-xs text-slate-500">Umumiy aniqlik</p>
              <p className="mt-0.5 text-xl font-bold text-slate-900 tabular-nums">
                {deck.accuracy}%
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Filter Toolbar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              setPage(1);
            }}
            placeholder="So'z yoki tarjima bo'yicha qidirish..."
            aria-label="So'z qidirish"
            className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3.5 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={levelFilter}
            onChange={(e) => {
              setLevelFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Leitner darajasi filtri"
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-600"
          >
            <option value="">Barcha darajalar</option>
            {[0, 1, 2, 3, 4, 5].map((lvl) => (
              <option key={lvl} value={String(lvl)}>
                Daraja {lvl}
              </option>
            ))}
          </select>

          <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={dueOnly}
              onChange={(e) => {
                setDueOnly(e.target.checked);
                setPage(1);
              }}
              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
            />
            <span>Faqat bugun takrorlanadiganlar</span>
          </label>
        </div>
      </div>

      {/* Words Table */}
      {deleteError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {deleteError}
        </div>
      )}
      {wordsQuery.isLoading ? (
        <TableSkeleton rows={6} />
      ) : wordsQuery.isError ? (
        <ErrorState
          message={extractApiError(wordsQuery.error).message}
          onRetry={() => void wordsQuery.refetch()}
        />
      ) : words.length === 0 ? (
        <EmptyState
          title="So'zlar topilmadi"
          description="Filtr shartlarini o'zgartiring yoki to'plamga yangi so'zlar qo'shing."
          action={
            <>
              <button
                type="button"
                onClick={() => {
                  setEditingWord(null);
                  setWordFormError(null);
                  setWordModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                <Plus className="h-4 w-4" />
                So&apos;z qo&apos;shish
              </button>
              <button
                type="button"
                onClick={() => {
                  setBulkFormError(null);
                  setBulkModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Ommaviy qo&apos;shish
              </button>
            </>
          }
        />
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">So&apos;z</th>
                  <th className="px-4 py-3.5">Tarjima va misol</th>
                  <th className="px-4 py-3.5">Daraja</th>
                  <th className="px-4 py-3.5">Aniqlik</th>
                  <th className="px-4 py-3.5">Keyingi takror</th>
                  <th className="px-4 py-3.5 text-right">Amallar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {words.map((word) => {
                  const totalAttempts = word.correctCount + word.wrongCount;
                  const accuracy =
                    totalAttempts === 0
                      ? 0
                      : Math.round((word.correctCount / totalAttempts) * 100);
                  const isDue = isDueTodayOrPast(word.nextReviewDate);

                  return (
                    <tr key={word.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3.5 font-semibold text-slate-900">{word.term}</td>
                      <td className="px-4 py-3.5">
                        <p className="text-slate-800">{word.translation}</p>
                        {word.example && (
                          <p className="mt-0.5 text-xs text-slate-500 line-clamp-1">
                            {word.example}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold tabular-nums ${
                            word.level >= 4
                              ? 'bg-emerald-50 text-emerald-700'
                              : word.level >= 2
                                ? 'bg-blue-50 text-blue-700'
                                : 'bg-amber-50 text-amber-800'
                          }`}
                        >
                          L{word.level}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 tabular-nums text-slate-700 whitespace-nowrap">
                        {totalAttempts === 0 ? '—' : `${accuracy}%`}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`text-xs font-medium tabular-nums ${
                            isDue ? 'text-blue-700 font-semibold' : 'text-slate-500'
                          }`}
                        >
                          {isDue ? 'Bugun' : formatTashkentDate(word.nextReviewDate)}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingWord(word);
                              setWordFormError(null);
                              setWordModalOpen(true);
                            }}
                            aria-label={`${word.term} tahrirlash`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setWordToDelete(word)}
                            aria-label={`${word.term} o'chirish`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="border-t border-slate-100 px-4 py-3 flex items-center justify-between gap-4">
              <p className="text-xs text-slate-500 tabular-nums">
                Jami {totalWords} ta so&apos;z · Sahifa {page} / {totalPages}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Oldingi
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  Keyingi
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <WordFormModal
        open={wordModalOpen}
        editingWord={editingWord}
        serverError={wordFormError}
        isSubmitting={saveWordMutation.isPending}
        onSubmit={(values) => saveWordMutation.mutate(values)}
        onClose={() => {
          setWordModalOpen(false);
          setEditingWord(null);
        }}
      />

      <BulkWordModal
        open={bulkModalOpen}
        serverError={bulkFormError}
        isSubmitting={bulkMutation.isPending}
        onSubmit={(items) => bulkMutation.mutate(items)}
        onClose={() => setBulkModalOpen(false)}
      />

      <ConfirmModal
        open={Boolean(wordToDelete)}
        title="So'zni o'chirish"
        description={`"${wordToDelete?.term ?? ''}" so'zini to'plamdan o'chirmoqchimisiz?`}
        confirmLabel="Ha, o'chirish"
        isPending={deleteWordMutation.isPending}
        onConfirm={() => {
          if (wordToDelete) {
            deleteWordMutation.mutate(wordToDelete.id);
          }
        }}
        onCancel={() => setWordToDelete(null)}
      />
    </div>
  );
}
