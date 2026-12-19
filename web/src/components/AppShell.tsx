import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Bell, BookOpen, Flame, LogOut, Menu, User, X } from 'lucide-react';
import { getMeApi } from '../api/auth';
import { useAuth } from '../hooks/useAuth';
import { useReminders } from '../hooks/useReminders';

export function AppShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const { data: remindersData } = useReminders();
  const unreadCount = remindersData?.meta.unreadCount ?? 0;

  const { data: meData } = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: getMeApi,
  });
  const streak = meData?.streak ?? 0;

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const navLinks = [
    { to: '/', label: 'Bugun', end: true },
    { to: '/decks', label: "To'plamlar", end: false },
    { to: '/stats', label: 'Statistika', end: false },
    { to: '/reminders', label: 'Eslatmalar', end: false, badge: unreadCount },
    { to: '/profile', label: 'Profil', end: false },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          {/* Zone 1: Brand */}
          <Link
            to="/"
            className="flex items-center gap-2.5 text-slate-900 shrink-0 whitespace-nowrap"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white">
              <BookOpen className="h-4.5 w-4.5" />
            </span>
            <span className="font-display text-lg font-bold tracking-tight">So&apos;zlar</span>
          </Link>

          {/* Zone 2: Primary Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1" aria-label="Asosiy navigatsiya">
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                <span>{item.label}</span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span
                    className="inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-rose-600 px-1.5 text-[11px] font-semibold text-white tabular-nums"
                    aria-label={`${item.badge} ta o'qilmagan eslatma`}
                  >
                    {item.badge}
                  </span>
                )}
              </NavLink>
            ))}
          </nav>

          {/* Zone 3: User Utility Controls */}
          <div className="flex items-center gap-2 shrink-0">
            <div
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-800 whitespace-nowrap shrink-0 tabular-nums"
              title="Kunlik o'quv seriyasi"
            >
              <Flame className="h-3.5 w-3.5 text-amber-600" />
              <span>{streak} kun</span>
            </div>

            <Link
              to="/reminders"
              className="md:hidden relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100"
              aria-label="Eslatmalar"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-md bg-rose-600 px-1 text-[10px] font-bold text-white tabular-nums">
                  {unreadCount}
                </span>
              )}
            </Link>

            <Link
              to="/profile"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0"
            >
              <User className="h-4 w-4 text-slate-500" />
              <span className="max-w-[110px] truncate">{user?.name}</span>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="hidden md:inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0"
            >
              <LogOut className="h-4 w-4" />
              <span>Chiqish</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="md:hidden inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 shrink-0"
              aria-label="Menyuni ochish"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Navigation */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1">
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium ${
                    isActive
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`
                }
              >
                <span>{item.label}</span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span className="rounded-md bg-rose-600 px-2 py-0.5 text-xs font-semibold text-white tabular-nums">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            ))}
            <div className="pt-2 mt-2 border-t border-slate-100 flex items-center justify-between px-3 py-1.5">
              <span className="text-xs font-medium text-slate-500">
                Seriya: <strong className="text-amber-700 tabular-nums">{streak} kun</strong>
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-rose-600"
              >
                <LogOut className="h-4 w-4" />
                Chiqish
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <Outlet />
      </main>
    </div>
  );
}
