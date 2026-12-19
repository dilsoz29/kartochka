import { describe, expect, it } from '@jest/globals';
import { calculateStreak } from '../../src/utils/streak';

describe('Streak calculation unit tests', () => {
  it('returns 0 for an empty list', () => {
    expect(calculateStreak([], '2026-11-20')).toBe(0);
  });

  it('returns 1 for a single review on today', () => {
    expect(calculateStreak(['2026-11-20'], '2026-11-20')).toBe(1);
  });

  it('stops counting at a gap in dates', () => {
    // 20-nov present, 19-nov missing, 18-nov & 17-nov present -> streak is 1
    expect(
      calculateStreak(['2026-11-20', '2026-11-18', '2026-11-17'], '2026-11-20'),
    ).toBe(1);
  });

  it('keeps streak alive when today has no review yet but yesterday does', () => {
    expect(
      calculateStreak(['2026-11-19', '2026-11-18', '2026-11-17'], '2026-11-20'),
    ).toBe(3);
  });

  it('returns 0 when neither today nor yesterday has a review', () => {
    expect(calculateStreak(['2026-11-18', '2026-11-17'], '2026-11-20')).toBe(0);
  });

  it('handles month transitions cleanly (Jan 31 -> Feb 1)', () => {
    expect(
      calculateStreak(['2026-02-02', '2026-02-01', '2026-01-31', '2026-01-30'], '2026-02-02'),
    ).toBe(4);
  });

  it('handles year transitions cleanly (Dec 31 -> Jan 1)', () => {
    expect(
      calculateStreak(['2026-01-02', '2026-01-01', '2025-12-31', '2025-12-30'], '2026-01-02'),
    ).toBe(4);
  });

  it('handles leap year Feb 29 correctly (2024-02-28 -> 2024-02-29 -> 2024-03-01)', () => {
    expect(
      calculateStreak(['2024-03-01', '2024-02-29', '2024-02-28'], '2024-03-01'),
    ).toBe(3);
    // In non-leap year 2025, Feb 28 -> Mar 1 is consecutive (2 days)
    expect(
      calculateStreak(['2025-03-01', '2025-02-28'], '2025-03-01'),
    ).toBe(2);
  });

  it('deduplicates multiple reviews on the same day and ignores future dates', () => {
    expect(
      calculateStreak(
        ['2026-11-25', '2026-11-20', '2026-11-20', '2026-11-19'],
        '2026-11-20',
      ),
    ).toBe(2);
  });
});
