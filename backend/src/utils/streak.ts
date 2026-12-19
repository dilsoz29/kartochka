import { addDaysToDateString, getTashkentToday } from './date';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Calculates the current consecutive study streak (in days) ending today or yesterday.
 * Supports empty lists, single-day streaks, gaps, active yesterday when today has not
 * been reviewed yet, and calendar transitions across months, years, and leap years.
 */
export function calculateStreak(
  reviewDates: string[],
  today: string = getTashkentToday(),
): number {
  if (reviewDates.length === 0) {
    return 0;
  }

  const validDates = new Set(
    reviewDates.filter((d) => DATE_PATTERN.test(d) && d <= today),
  );

  if (validDates.size === 0) {
    return 0;
  }

  const yesterday = addDaysToDateString(today, -1);
  let cursor: string;

  if (validDates.has(today)) {
    cursor = today;
  } else if (validDates.has(yesterday)) {
    cursor = yesterday;
  } else {
    return 0;
  }

  let streak = 0;
  while (validDates.has(cursor)) {
    streak += 1;
    cursor = addDaysToDateString(cursor, -1);
  }

  return streak;
}
