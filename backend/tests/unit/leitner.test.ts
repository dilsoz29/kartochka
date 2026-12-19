import { describe, expect, it } from '@jest/globals';
import {
  LEITNER_INTERVALS,
  calculateNextReview,
  computeDeckStats,
  sortDueWords,
} from '../../src/utils/leitner';

describe('Leitner algorithm unit tests', () => {
  const today = '2026-11-20';

  it('defines expected Leitner day intervals [0, 1, 2, 4, 7, 14]', () => {
    expect(LEITNER_INTERVALS).toEqual([0, 1, 2, 4, 7, 14]);
  });

  it('promotes level 0 -> 1 -> 2 -> 3 -> 4 -> 5 sequentially on "known" with accurate nextReviewDate', () => {
    const expectedDays = [1, 2, 4, 7, 14];
    const expectedDates = [
      '2026-11-21',
      '2026-11-22',
      '2026-11-24',
      '2026-11-27',
      '2026-12-04',
    ];

    let level = 0;
    let correctCount = 0;

    for (let step = 0; step < 5; step += 1) {
      const next = calculateNextReview({
        currentLevel: level,
        correctCount,
        wrongCount: 0,
        result: 'known',
        today,
      });

      expect(next.level).toBe(step + 1);
      expect(next.correctCount).toBe(step + 1);
      expect(next.wrongCount).toBe(0);
      expect(next.nextReviewDate).toBe(expectedDates[step]);
      expect(LEITNER_INTERVALS[next.level]).toBe(expectedDays[step]);

      level = next.level;
      correctCount = next.correctCount;
    }
  });

  it('keeps level at 5 when already at max level 5 and answered "known"', () => {
    const next = calculateNextReview({
      currentLevel: 5,
      correctCount: 10,
      wrongCount: 1,
      result: 'known',
      today,
    });

    expect(next.level).toBe(5);
    expect(next.correctCount).toBe(11);
    expect(next.wrongCount).toBe(1);
    expect(next.nextReviewDate).toBe('2026-12-04');
  });

  it('resets level to 0 and schedules nextReviewDate = today on "unknown"', () => {
    for (const startLevel of [0, 1, 3, 5]) {
      const next = calculateNextReview({
        currentLevel: startLevel,
        correctCount: 4,
        wrongCount: 2,
        result: 'unknown',
        today,
      });

      expect(next.level).toBe(0);
      expect(next.correctCount).toBe(4);
      expect(next.wrongCount).toBe(3);
      expect(next.nextReviewDate).toBe(today);
    }
  });

  it('sorts due words by level ASC, wrongCount DESC, then tie-breaker', () => {
    const words = [
      { id: 1, level: 2, wrongCount: 5 },
      { id: 2, level: 0, wrongCount: 1 },
      { id: 3, level: 0, wrongCount: 4 },
      { id: 4, level: 1, wrongCount: 3 },
    ];
    const sorted = sortDueWords(words, () => 0.5);
    expect(sorted.map((w) => w.id)).toEqual([3, 2, 4, 1]);
  });

  it('computes deck stats accurately including zero-attempt accuracy', () => {
    const stats = computeDeckStats(
      [
        { level: 0, correctCount: 1, wrongCount: 2, nextReviewDate: '2026-11-19' },
        { level: 4, correctCount: 4, wrongCount: 0, nextReviewDate: '2026-11-25' },
        { level: 5, correctCount: 5, wrongCount: 0, nextReviewDate: '2026-11-20' },
      ],
      today,
    );
    expect(stats).toEqual({
      wordCount: 3,
      dueCount: 2,
      masteredCount: 2,
      accuracy: 83,
    });

    expect(computeDeckStats([], today)).toEqual({
      wordCount: 0,
      dueCount: 0,
      masteredCount: 0,
      accuracy: 0,
    });
  });
});
