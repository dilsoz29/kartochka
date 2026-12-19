import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { X } from 'lucide-react';
import { wordFormSchema, type WordFormValues } from '../lib/validators';
import type { WordItem } from '../types/api';

interface WordFormModalProps {
  open: boolean;
  editingWord: WordItem | null;
  serverError: string | null;
  isSubmitting: boolean;
  onSubmit: (values: WordFormValues) => void;
  onClose: () => void;
}

export function WordFormModal({
  open,
  editingWord,
  serverError,
  isSubmitting,
  onSubmit,
  onClose,
}: WordFormModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<WordFormValues>({
    resolver: zodResolver(wordFormSchema),
    defaultValues: {
      term: '',
      translation: '',
      example: '',
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        term: editingWord?.term ?? '',
        translation: editingWord?.translation ?? '',
        example: editingWord?.example ?? '',
      });
    }
  }, [open, editingWord, reset]);

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [open, isSubmitting, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 px-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="word-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between gap-4">
          <h3 id="word-modal-title" className="text-lg font-semibold text-slate-900">
            {editingWord ? "So'zni tahrirlash" : "Yangi so'z qo'shish"}
          </h3>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Yopish"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4">
          {serverError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
              {serverError}
            </div>
          )}

          <div>
            <label htmlFor="word-term" className="block text-sm font-medium text-slate-700">
              So&apos;z / Ibora
            </label>
            <input
              id="word-term"
              type="text"
              autoFocus
              placeholder="Masalan: resilient"
              {...register('term')}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
            />
            {errors.term && <p className="mt-1 text-xs text-rose-600">{errors.term.message}</p>}
          </div>

          <div>
            <label htmlFor="word-translation" className="block text-sm font-medium text-slate-700">
              Tarjima
            </label>
            <input
              id="word-translation"
              type="text"
              placeholder="Masalan: chidamli, matonatli"
              {...register('translation')}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
            />
            {errors.translation && (
              <p className="mt-1 text-xs text-rose-600">{errors.translation.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="word-example" className="block text-sm font-medium text-slate-700">
              Misol gap (ixtiyoriy)
            </label>
            <textarea
              id="word-example"
              rows={2}
              placeholder="Masalan: She remained resilient despite difficulties."
              {...register('example')}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
            />
            {errors.example && (
              <p className="mt-1 text-xs text-rose-600">{errors.example.message}</p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              Bekor qilish
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap"
            >
              {isSubmitting ? 'Saqlanmoqda...' : editingWord ? 'Saqlash' : "Qo'shish"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
