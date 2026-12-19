import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft } from 'lucide-react';
import { createDeckApi, getDeckApi, updateDeckApi } from '../api/decks';
import { ErrorState } from '../components/ErrorState';
import { PageHeaderSkeleton } from '../components/LoadingSkeleton';
import { extractApiError } from '../lib/errors';
import { deckFormSchema, type DeckFormValues } from '../lib/validators';
import { DECK_CATEGORIES } from '../types/api';

const PRESET_COLORS = [
  '#2563eb',
  '#16a34a',
  '#ea580c',
  '#7c3aed',
  '#0891b2',
  '#db2777',
] as const;

export function DeckFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const deckId = Number(id);
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [serverError, setServerError] = useState<string | null>(null);

  const deckQuery = useQuery({
    queryKey: ['deck', deckId],
    queryFn: () => getDeckApi(deckId),
    enabled: isEdit && Number.isFinite(deckId) && deckId > 0,
  });

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<DeckFormValues>({
    resolver: zodResolver(deckFormSchema),
    defaultValues: {
      title: '',
      description: '',
      category: 'Ingliz tili',
      dailyGoal: 15,
      reminderTime: '20:00',
      color: '#2563eb',
    },
  });

  useEffect(() => {
    if (deckQuery.data) {
      const cat = DECK_CATEGORIES.includes(
        deckQuery.data.category as (typeof DECK_CATEGORIES)[number],
      )
        ? (deckQuery.data.category as (typeof DECK_CATEGORIES)[number])
        : 'Boshqa';
      reset({
        title: deckQuery.data.title,
        description: deckQuery.data.description,
        category: cat,
        dailyGoal: deckQuery.data.dailyGoal,
        reminderTime: deckQuery.data.reminderTime,
        color: deckQuery.data.color,
      });
    }
  }, [deckQuery.data, reset]);

  const mutation = useMutation({
    mutationFn: (values: DeckFormValues) =>
      isEdit ? updateDeckApi(deckId, values) : createDeckApi(values),
    onSuccess: (saved) => {
      void qc.invalidateQueries({ queryKey: ['decks'] });
      void qc.invalidateQueries({ queryKey: ['deck', saved.id] });
      void qc.invalidateQueries({ queryKey: ['stats'] });
      navigate(`/decks/${saved.id}`, { replace: true });
    },
    onError: (err) => {
      setServerError(extractApiError(err).message);
    },
  });

  const selectedColor = watch('color');

  if (isEdit && deckQuery.isLoading) {
    return <PageHeaderSkeleton />;
  }

  if (isEdit && deckQuery.isError) {
    return (
      <ErrorState
        message={extractApiError(deckQuery.error).message}
        onRetry={() => void deckQuery.refetch()}
      />
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center gap-3">
        <Link
          to={isEdit ? `/decks/${deckId}` : '/decks'}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
        >
          <ArrowLeft className="h-4 w-4" />
          Orqaga
        </Link>
        <h1 className="font-display text-2xl font-bold text-slate-900">
          {isEdit ? "To'plamni tahrirlash" : "Yangi to'plam yaratish"}
        </h1>
      </div>

      <form
        onSubmit={handleSubmit((values) => {
          setServerError(null);
          mutation.mutate(values);
        })}
        className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5"
      >
        {serverError && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          >
            {serverError}
          </div>
        )}

        <div>
          <label htmlFor="deck-title" className="block text-sm font-medium text-slate-700">
            To&apos;plam nomi
          </label>
          <input
            id="deck-title"
            type="text"
            placeholder="Masalan: IELTS Academic Vocabulary"
            {...register('title')}
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
          />
          {errors.title && <p className="mt-1 text-xs text-rose-600">{errors.title.message}</p>}
        </div>

        <div>
          <label htmlFor="deck-description" className="block text-sm font-medium text-slate-700">
            Tavsif (ixtiyoriy)
          </label>
          <textarea
            id="deck-description"
            rows={3}
            placeholder="To'plam haqida qisqacha izoh..."
            {...register('description')}
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
          />
          {errors.description && (
            <p className="mt-1 text-xs text-rose-600">{errors.description.message}</p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="deck-category" className="block text-sm font-medium text-slate-700">
              Kategoriya
            </label>
            <select
              id="deck-category"
              {...register('category')}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-600"
            >
              {DECK_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            {errors.category && (
              <p className="mt-1 text-xs text-rose-600">{errors.category.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="deck-daily-goal" className="block text-sm font-medium text-slate-700">
              Kunlik maqsad (so&apos;z)
            </label>
            <input
              id="deck-daily-goal"
              type="number"
              min={1}
              max={200}
              {...register('dailyGoal', { valueAsNumber: true })}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 tabular-nums outline-none focus:border-blue-600"
            />
            {errors.dailyGoal && (
              <p className="mt-1 text-xs text-rose-600">{errors.dailyGoal.message}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="deck-reminder-time"
              className="block text-sm font-medium text-slate-700"
            >
              Eslatma vaqti
            </label>
            <input
              id="deck-reminder-time"
              type="time"
              {...register('reminderTime')}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 tabular-nums outline-none focus:border-blue-600"
            />
            {errors.reminderTime && (
              <p className="mt-1 text-xs text-rose-600">{errors.reminderTime.message}</p>
            )}
          </div>
        </div>

        <div>
          <span className="block text-sm font-medium text-slate-700">To&apos;plam rangi</span>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            {PRESET_COLORS.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => setValue('color', hex, { shouldValidate: true })}
                aria-label={`Rang ${hex}`}
                className={`h-9 w-9 rounded-xl border-2 transition-transform ${
                  (selectedColor ?? '').toLowerCase() === hex
                    ? 'scale-110 border-slate-900'
                    : 'border-transparent'
                }`}
                style={{ backgroundColor: hex }}
              />
            ))}
            <input
              type="text"
              aria-label="Maxsus rang kodi"
              {...register('color')}
              className="w-28 rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 outline-none focus:border-blue-600"
            />
          </div>
          {errors.color && <p className="mt-1 text-xs text-rose-600">{errors.color.message}</p>}
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
          <Link
            to={isEdit ? `/decks/${deckId}` : '/decks'}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            Bekor qilish
          </Link>
          <button
            type="submit"
            disabled={mutation.isPending}
            className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap"
          >
            {mutation.isPending
              ? 'Saqlanmoqda...'
              : isEdit
                ? "O'zgarishlarni saqlash"
                : "To'plamni yaratish"}
          </button>
        </div>
      </form>
    </div>
  );
}
