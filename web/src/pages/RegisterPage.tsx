import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { BookOpen } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { extractApiError } from '../lib/errors';
import { registerFormSchema, type RegisterFormValues } from '../lib/validators';

export function RegisterPage() {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerFormSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
    },
  });

  const onSubmit = async (values: RegisterFormValues) => {
    setServerError(null);
    try {
      await registerUser(values);
      navigate('/', { replace: true });
    } catch (err) {
      setServerError(extractApiError(err, "Ro'yxatdan o'tishda xatolik yuz berdi").message);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center px-4 py-12">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-sm">
            <BookOpen className="h-6 w-6" />
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-900">So&apos;zlar</h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Yangi hisob oching va har kuni yangi so&apos;zlarni o&apos;zlashtiring
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Ro&apos;yxatdan o&apos;tish</h2>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4" noValidate>
            {serverError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
              >
                {serverError}
              </div>
            )}

            <div>
              <label htmlFor="reg-name" className="block text-sm font-medium text-slate-700">
                Ismingiz
              </label>
              <input
                id="reg-name"
                type="text"
                autoComplete="name"
                placeholder="Masalan: Jasur"
                {...register('name')}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
              />
              {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name.message}</p>}
            </div>

            <div>
              <label htmlFor="reg-email" className="block text-sm font-medium text-slate-700">
                Elektron pochta
              </label>
              <input
                id="reg-email"
                type="email"
                autoComplete="email"
                placeholder="jasur@mail.uz"
                {...register('email')}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
              />
              {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>}
            </div>

            <div>
              <label htmlFor="reg-password" className="block text-sm font-medium text-slate-700">
                Parol
              </label>
              <input
                id="reg-password"
                type="password"
                autoComplete="new-password"
                placeholder="Kamida 6 ta belgi"
                {...register('password')}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
              />
              {errors.password && (
                <p className="mt-1 text-xs text-rose-600">{errors.password.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {isSubmitting ? 'Yaratilmoqda...' : "Hisob ochish"}
            </button>
          </form>

          <p className="mt-5 border-t border-slate-100 pt-4 text-center text-xs text-slate-500">
            Allaqachon hisobingiz bormi?{' '}
            <Link to="/login" className="font-semibold text-slate-900 hover:text-blue-600">
              Tizimga kirish
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
