import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, LogOut } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { formatTashkentDate } from '../lib/date';
import { extractApiError } from '../lib/errors';
import { profileFormSchema, type ProfileFormValues } from '../lib/validators';

export function ProfilePage() {
  const { user, updateProfile, logout } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      name: user?.name ?? '',
      reminderTime: user?.reminderTime ?? '20:00',
      remindersEnabled: user?.remindersEnabled ?? true,
    },
  });

  useEffect(() => {
    if (user) {
      reset({
        name: user.name,
        reminderTime: user.reminderTime,
        remindersEnabled: user.remindersEnabled,
      });
    }
  }, [user, reset]);

  const onSubmit = async (values: ProfileFormValues) => {
    setServerError(null);
    setSavedNotice(false);
    try {
      await updateProfile(values);
      setSavedNotice(true);
    } catch (err) {
      setServerError(extractApiError(err).message);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">Profil sozlamalari</h1>
        <p className="mt-1 text-sm text-slate-600">
          Ismingiz va kunlik eslatma sozlamalarini boshqaring
        </p>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
        <div className="border-b border-slate-100 pb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Elektron pochta</p>
            <p className="text-sm font-semibold text-slate-900">{user?.email}</p>
          </div>
          {user?.createdAt && (
            <p className="text-xs text-slate-500">
              Ro&apos;yxatdan o&apos;tgan: {formatTashkentDate(user.createdAt)}
            </p>
          )}
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {serverError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
            >
              {serverError}
            </div>
          )}

          {savedNotice && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-700"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>Profil sozlamalari muvaffaqiyatli saqlandi.</span>
            </div>
          )}

          <div>
            <label htmlFor="profile-name" className="block text-sm font-medium text-slate-700">
              Ism
            </label>
            <input
              id="profile-name"
              type="text"
              {...register('name')}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
            />
            {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name.message}</p>}
          </div>

          <div>
            <label htmlFor="profile-reminder-time" className="block text-sm font-medium text-slate-700">
              Kunlik eslatma vaqti (Toshkent vaqti)
            </label>
            <input
              id="profile-reminder-time"
              type="time"
              {...register('reminderTime')}
              className="mt-1.5 w-full max-w-xs rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 tabular-nums outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
            />
            {errors.reminderTime && (
              <p className="mt-1 text-xs text-rose-600">{errors.reminderTime.message}</p>
            )}
          </div>

          <label className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-slate-900">Kunlik eslatmalarni yoqish</p>
              <p className="text-xs text-slate-500">
                Takrorlash kerak bo&apos;lgan so&apos;zlar bo&apos;lsa bildirishnoma yaratiladi
              </p>
            </div>
            <input
              type="checkbox"
              {...register('remindersEnabled')}
              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
            />
          </label>

          <div className="flex items-center justify-between border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-medium text-rose-700 hover:bg-rose-100 whitespace-nowrap"
            >
              <LogOut className="h-4 w-4" />
              Hisobdan chiqish
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap"
            >
              {isSubmitting ? 'Saqlanmoqda...' : 'Saqlash'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
