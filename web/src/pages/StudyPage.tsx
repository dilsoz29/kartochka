import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  CheckCircle2,
  RotateCw,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import { getDeckApi } from '../api/decks';
import { listWordsApi, reviewWordApi } from '../api/words';
import { ErrorState } from '../components/ErrorState';
import { PageHeaderSkeleton } from '../components/LoadingSkeleton';
import { extractApiError } from '../lib/errors';
import type { WordItem } from '../types/api';

export function StudyPage() {
  const { id } = useParams<{ id: string }>();
  const deckId = Number(id);
  const qc = useQueryClient();
  const validDeckId = Number.isFinite(deckId) && deckId > 0;

  const [queue, setQueue] = useState<WordItem[] | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<'known' | 'unknown' | null>(null);
  const [knownCount, setKnownCount] = useState(0);
  const [unknownWords, setUnknownWords] = useState<WordItem[]>([]);

  const submitLockRef = useRef(false);
  const initializedForDeckRef = useRef<number | null>(null);

  const deckQuery = useQuery({
    queryKey: ['deck', deckId],
    queryFn: () => getDeckApi(deckId),
    enabled: validDeckId,
  });

  const dueQuery = useQuery({
    queryKey: ['study-due-words', deckId],
    queryFn: () => listWordsApi(deckId, { due: true, limit: 100 }),
    enabled: validDeckId,
    staleTime: 0,
  });

  useEffect(() => {
    initializedForDeckRef.current = null;
    setQueue(null);
    setCurrentIndex(0);
    setIsFlipped(false);
    setKnownCount(0);
    setUnknownWords([]);
    setSubmitError(null);
    setPendingAction(null);
  }, [deckId]);

  useEffect(() => {
    if (dueQuery.data && initializedForDeckRef.current !== deckId) {
      initializedForDeckRef.current = deckId;
      setQueue(dueQuery.data.data);
      setCurrentIndex(0);
      setIsFlipped(false);
      setKnownCount(0);
      setUnknownWords([]);
      setSubmitError(null);
      setPendingAction(null);
    }
  }, [dueQuery.data, deckId]);

  const currentCard =
    queue && currentIndex < queue.length ? queue[currentIndex] : undefined;

  const submitReview = useCallback(
    async (result: 'known' | 'unknown') => {
      if (!currentCard || submitLockRef.current) {
        return;
      }

      submitLockRef.current = true;
      setIsSubmitting(true);
      setPendingAction(result);
      setSubmitError(null);

      try {
        await reviewWordApi(currentCard.id, result);

        if (result === 'known') {
          setKnownCount((c) => c + 1);
        } else {
          setUnknownWords((prev) => [...prev, currentCard]);
        }

        setIsFlipped(false);
        setCurrentIndex((idx) => idx + 1);
        setPendingAction(null);

        void qc.invalidateQueries({ queryKey: ['deck', deckId] });
        void qc.invalidateQueries({ queryKey: ['decks'] });
        void qc.invalidateQueries({ queryKey: ['stats'] });
        void qc.invalidateQueries({ queryKey: ['words', deckId] });
        void qc.invalidateQueries({ queryKey: ['auth', 'me'] });
      } catch (err) {
        setSubmitError(
          extractApiError(err, "Natijani saqlashda xatolik yuz berdi. Qayta urinib ko'ring.").message,
        );
      } finally {
        submitLockRef.current = false;
        setIsSubmitting(false);
      }
    },
    [currentCard, deckId, qc],
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!currentCard || isSubmitting) return;
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) {
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        setIsFlipped((prev) => !prev);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        void submitReview('unknown');
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        void submitReview('known');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentCard, isSubmitting, submitReview]);

  const startRetryUnknown = () => {
    if (unknownWords.length === 0) return;
    setQueue([...unknownWords]);
    setCurrentIndex(0);
    setIsFlipped(false);
    setKnownCount(0);
    setUnknownWords([]);
    setSubmitError(null);
    setPendingAction(null);
  };

  if (!validDeckId) {
    return <ErrorState message="To'plam identifikatori noto'g'ri." />;
  }

  if (deckQuery.isLoading || dueQuery.isLoading || queue === null) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <PageHeaderSkeleton />
        <div className="h-72 rounded-2xl border border-slate-200 bg-white animate-pulse" />
      </div>
    );
  }

  if (deckQuery.isError || dueQuery.isError) {
    const err = deckQuery.error ?? dueQuery.error;
    return (
      <ErrorState
        message={extractApiError(err).message}
        onRetry={() => {
          void deckQuery.refetch();
          void dueQuery.refetch();
        }}
      />
    );
  }

  const deck = deckQuery.data;

  // Case 1: Empty queue at the start ("Bugunga takrorlash tugadi 🎉")
  if (queue.length === 0) {
    return (
      <div className="mx-auto max-w-xl py-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Bugunga takrorlash tugadi 🎉
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            &ldquo;{deck?.title}&rdquo; to&apos;plamida bugun takrorlanishi kerak bo&apos;lgan so&apos;z
            qolmadi.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              to={`/decks/${deckId}`}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              So&apos;zlar ro&apos;yxatiga o&apos;tish
            </Link>
            <Link
              to="/"
              className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Bugun sahifasiga qaytish
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Case 2: Session completed -> Summary screen
  if (currentIndex >= queue.length) {
    const totalSession = knownCount + unknownWords.length;
    const accuracy =
      totalSession === 0 ? 0 : Math.round((knownCount / totalSession) * 100);

    return (
      <div className="mx-auto max-w-xl py-6 space-y-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Sessiya yakunlandi!
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">{deck?.title}</p>

          <div className="mt-6 grid grid-cols-3 gap-3">
            <div className="rounded-xl bg-emerald-50 px-3 py-3.5">
              <p className="text-xs font-medium text-emerald-700">Bildim</p>
              <p className="mt-1 text-2xl font-bold text-emerald-800 tabular-nums">
                {knownCount}
              </p>
            </div>
            <div className="rounded-xl bg-rose-50 px-3 py-3.5">
              <p className="text-xs font-medium text-rose-700">Bilmadim</p>
              <p className="mt-1 text-2xl font-bold text-rose-800 tabular-nums">
                {unknownWords.length}
              </p>
            </div>
            <div className="rounded-xl bg-slate-100 px-3 py-3.5">
              <p className="text-xs font-medium text-slate-600">Aniqlik</p>
              <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">{accuracy}%</p>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            {unknownWords.length > 0 && (
              <button
                type="button"
                onClick={startRetryUnknown}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-700 whitespace-nowrap"
              >
                <RotateCw className="h-4 w-4" />
                Bilmaganlarni qayta takrorlash ({unknownWords.length})
              </button>
            )}
            <Link
              to={`/decks/${deckId}`}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              To&apos;plamga qaytish
            </Link>
            <Link
              to="/"
              className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 whitespace-nowrap"
            >
              Bosh sahifa
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const progressPercent = Math.round((currentIndex / queue.length) * 100);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Link
          to={`/decks/${deckId}`}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
        >
          <ArrowLeft className="h-4 w-4" />
          Chiqish
        </Link>

        <div className="text-right">
          <p className="text-xs font-medium text-slate-500">{deck?.title}</p>
          <p className="text-sm font-bold text-slate-900 tabular-nums">
            {currentIndex + 1} / {queue.length}
          </p>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="space-y-2">
        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
          <div
            className="h-full rounded-full bg-blue-600 transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-xs text-slate-500 tabular-nums">
          <span>Bildim: {knownCount}</span>
          <span>Bilmadim: {unknownWords.length}</span>
        </div>
      </div>

      {/* 3D Flip Card */}
      <div className="flashcard-perspective">
        <div
          role="button"
          tabIndex={0}
          aria-label="Kartochkani aylantirish"
          onClick={() => {
            if (!isSubmitting) setIsFlipped((prev) => !prev);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !isSubmitting) {
              e.preventDefault();
              setIsFlipped((prev) => !prev);
            }
          }}
          className={`flashcard-inner relative h-80 w-full cursor-pointer select-none ${
            isFlipped ? 'is-flipped' : ''
          }`}
        >
          {/* Front Face */}
          <div className="flashcard-face absolute inset-0 flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>OLD TOMON · SO&apos;Z</span>
              <span className="font-mono tabular-nums">Daraja {currentCard?.level}</span>
            </div>

            <div className="my-auto text-center px-2">
              <p className="font-display text-3xl sm:text-4xl font-bold text-slate-900 break-words">
                {currentCard?.term}
              </p>
            </div>

            <p className="text-center text-xs text-slate-400">
              Tarjimani ko&apos;rish uchun kartochkani bosing yoki Space tugmasini bosing
            </p>
          </div>

          {/* Back Face */}
          <div className="flashcard-face flashcard-back absolute inset-0 flex flex-col justify-between rounded-2xl border border-blue-200 bg-blue-50/40 p-7 shadow-sm">
            <div className="flex items-center justify-between text-xs text-blue-600">
              <span>ORQA TOMON · TARJIMA</span>
              <span className="font-mono tabular-nums">{currentCard?.term}</span>
            </div>

            <div className="my-auto text-center space-y-3 px-2">
              <p className="font-display text-2xl sm:text-3xl font-bold text-slate-900 break-words">
                {currentCard?.translation}
              </p>
              {currentCard?.example && (
                <p className="mx-auto max-w-lg text-sm italic text-slate-600">
                  &ldquo;{currentCard.example}&rdquo;
                </p>
              )}
            </div>

            <p className="text-center text-xs text-slate-500">
              ← Bilmadim · Space aylantirish · Bildim →
            </p>
          </div>
        </div>
      </div>

      {/* Inline Submit Error + Retry */}
      {submitError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="text-sm text-rose-700">{submitError}</p>
          {pendingAction && (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => void submitReview(pendingAction)}
              className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 whitespace-nowrap self-start sm:self-auto"
            >
              Qayta urinish
            </button>
          )}
        </div>
      )}

      {/* Action Buttons */}
      <div className="grid grid-cols-3 gap-3">
        <button
          type="button"
          disabled={isSubmitting}
          onClick={() => void submitReview('unknown')}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-3.5 text-sm font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 whitespace-nowrap"
        >
          <ThumbsDown className="h-4 w-4 shrink-0" />
          <span>Bilmadim</span>
          <span className="hidden sm:inline text-xs opacity-70">(←)</span>
        </button>

        <button
          type="button"
          disabled={isSubmitting}
          onClick={() => setIsFlipped((prev) => !prev)}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap"
        >
          <RotateCw className="h-4 w-4 shrink-0" />
          <span>Aylantirish</span>
        </button>

        <button
          type="button"
          disabled={isSubmitting}
          onClick={() => void submitReview('known')}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3 py-3.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 whitespace-nowrap"
        >
          <ThumbsUp className="h-4 w-4 shrink-0" />
          <span>Bildim</span>
          <span className="hidden sm:inline text-xs opacity-80">(→)</span>
        </button>
      </div>
    </div>
  );
}
