const TASHKENT_TIMEZONE = 'Asia/Tashkent';

const UZ_MONTHS = [
  'yanvar',
  'fevral',
  'mart',
  'aprel',
  'may',
  'iyun',
  'iyul',
  'avgust',
  'sentabr',
  'oktabr',
  'noyabr',
  'dekabr',
] as const;

export function getTashkentToday(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TASHKENT_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());

  const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}

export function formatTashkentDate(dateInput: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateInput)) {
    const [year, monthStr, dayStr] = dateInput.split('-');
    const monthIndex = Number(monthStr) - 1;
    const dayNum = Number(dayStr);
    const monthName = UZ_MONTHS[monthIndex] ?? monthStr;
    return `${dayNum}-${monthName}, ${year}`;
  }

  const parsed = new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) return dateInput;

  const ymd = new Intl.DateTimeFormat('en-CA', {
    timeZone: TASHKENT_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(parsed);

  const [year, monthStr, dayStr] = ymd.split('-');
  const monthName = UZ_MONTHS[Number(monthStr) - 1] ?? monthStr;
  return `${Number(dayStr)}-${monthName}, ${year}`;
}

export function isDueTodayOrPast(nextReviewDate: string): boolean {
  return nextReviewDate <= getTashkentToday();
}
