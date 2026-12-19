import { describe, expect, it } from '@jest/globals';
import { addDaysToDateString, getTashkentToday } from '../../src/utils/date';

describe('Date utility unit tests (Asia/Tashkent UTC+5)', () => {
  it('returns tomorrow in Tashkent when UTC time is 20:00', () => {
    // 2026-11-20 20:00:00 UTC === 2026-11-21 01:00:00 Asia/Tashkent
    const utc20 = new Date('2026-11-20T20:00:00.000Z');
    expect(getTashkentToday(utc20)).toBe('2026-11-21');
  });

  it('crosses midnight accurately at UTC 19:00 boundary', () => {
    const beforeMidnight = new Date('2026-11-20T18:59:59.000Z');
    const atMidnight = new Date('2026-11-20T19:00:00.000Z');
    expect(getTashkentToday(beforeMidnight)).toBe('2026-11-20');
    expect(getTashkentToday(atMidnight)).toBe('2026-11-21');
  });

  it('adds and subtracts days across month, year, and leap-year boundaries', () => {
    expect(addDaysToDateString('2026-11-30', 1)).toBe('2026-12-01');
    expect(addDaysToDateString('2026-12-31', 4)).toBe('2027-01-04');
    expect(addDaysToDateString('2024-02-28', 1)).toBe('2024-02-29');
    expect(addDaysToDateString('2024-03-01', -1)).toBe('2024-02-29');
    expect(addDaysToDateString('2025-03-01', -1)).toBe('2025-02-28');
  });
});
