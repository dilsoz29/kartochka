import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';

export function NotFoundPage() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-600">
        <Compass className="h-7 w-7" />
      </div>
      <p className="font-mono text-sm font-semibold text-blue-600">404 XATO</p>
      <h1 className="mt-2 font-display text-3xl font-bold text-slate-900">Sahifa topilmadi</h1>
      <p className="mt-2 max-w-md text-sm text-slate-600">
        Siz izlayotgan manzil mavjud emas yoki ko&apos;chirilgan bo&apos;lishi mumkin.
      </p>
      <Link
        to="/"
        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
      >
        <ArrowLeft className="h-4 w-4" />
        Bosh sahifaga qaytish
      </Link>
    </div>
  );
}
