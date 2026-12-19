const TASHKENT_TIMEZONE = 'Asia/Tashkent';

export function getTashkentToday(now: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: TASHKENT_TIMEZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(now);
  } catch {
    const utcPlus5 = new Date(now.getTime() + 5 * 60 * 60 * 1000);
    return utcPlus5.toISOString().slice(0, 10);
  }
}

export function isDueTodayOrPast(nextReviewDate: string): boolean {
  return nextReviewDate <= getTashkentToday();
}
