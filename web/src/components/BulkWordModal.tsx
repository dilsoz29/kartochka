import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { parseBulkWordsText } from '../lib/validators';
import type { CreateWordInput } from '../api/words';

interface BulkWordModalProps {
  open: boolean;
  serverError: string | null;
  isSubmitting: boolean;
  onSubmit: (words: CreateWordInput[]) => void;
  onClose: () => void;
}

export function BulkWordModal({
  open,
  serverError,
  isSubmitting,
  onSubmit,
  onClose,
}: BulkWordModalProps) {
  const [rawText, setRawText] = useState('');
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (open) {
      setRawText('');
      setTouched(false);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [open, isSubmitting, onClose]);

  const parsed = useMemo(() => parseBulkWordsText(rawText), [rawText]);

  if (!open) return null;

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (parsed.errors.length > 0 || parsed.items.length === 0) {
      return;
    }
    onSubmit(parsed.items);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 px-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bulk-modal-title"
    >
      <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between gap-4">
          <h3 id="bulk-modal-title" className="text-lg font-semibold text-slate-900">
            Ommaviy so&apos;z qo&apos;shish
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

        <p className="mt-1.5 text-sm text-slate-600">
          Har bir qatorga <span className="font-mono text-slate-800">so&apos;z - tarjima</span>{' '}
          ko&apos;rinishida kiriting. Misol gap qo&apos;shish uchun{' '}
          <span className="font-mono text-slate-800">|</span> belgisidan foydalanishingiz mumkin.
        </p>

        <form onSubmit={handleFormSubmit} className="mt-4 space-y-4">
          {serverError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
              {serverError}
            </div>
          )}

          <div>
            <label htmlFor="bulk-words-input" className="block text-sm font-medium text-slate-700">
              So&apos;zlar ro&apos;yxati
            </label>
            <textarea
              id="bulk-words-input"
              rows={7}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder={`diligent - mehnatsevar | She is a diligent student.\npragmatic - amaliy\ncoherent - izchil`}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
            />
          </div>

          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="tabular-nums">
              Aniqlangan so&apos;zlar: <strong className="text-slate-900">{parsed.items.length}</strong> ta
            </span>
            <span>Maksimum 100 ta qator</span>
          </div>

          {touched && parsed.items.length === 0 && parsed.errors.length === 0 && (
            <p className="text-xs text-rose-600">Kamida 1 ta so&apos;z qatorini kiriting.</p>
          )}

          {parsed.errors.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800 space-y-1">
              {parsed.errors.slice(0, 4).map((err, i) => (
                <p key={i}>{err}</p>
              ))}
            </div>
          )}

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
              disabled={isSubmitting || parsed.errors.length > 0 || parsed.items.length === 0}
              className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap"
            >
              {isSubmitting ? 'Saqlanmoqda...' : `${parsed.items.length} ta so'zni qo'shish`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
