import { addDaysToDateString, getTashkentToday } from './date';

export const LEITNER_INTERVALS = [0, 1, 2, 4, 7, 14] as const;

export type ReviewResult = 'known' | 'unknown';

export interface ReviewComputationInput {
  currentLevel: number;
  correctCount: number;
  wrongCount: number;
  result: ReviewResult;
  today?: string;
}

export interface ReviewComputationOutput {
  level: number;
  correctCount: number;
  wrongCount: number;
  nextReviewDate: string;
}

export function calculateNextReview(input: ReviewComputationInput): ReviewComputationOutput {
  const today = input.today ?? getTashkentToday();

  if (input.result === 'known') {
    const nextLevel = Math.min(Math.max(input.currentLevel, 0) + 1, 5);
    const intervalDays = LEITNER_INTERVALS[nextLevel];
    return {
      level: nextLevel,
      correctCount: input.correctCount + 1,
      wrongCount: input.wrongCount,
      nextReviewDate: addDaysToDateString(today, intervalDays),
    };
  }

  return {
    level: 0,
    correctCount: input.correctCount,
    wrongCount: input.wrongCount + 1,
    nextReviewDate: today,
  };
}

export interface WordStatSnapshot {
  level: number;
  correctCount: number;
  wrongCount: number;
  nextReviewDate: string;
}

export interface DeckComputedStats {
  wordCount: number;
  dueCount: number;
  masteredCount: number;
  accuracy: number;
}

export function computeDeckStats(
  words: WordStatSnapshot[],
  today: string = getTashkentToday(),
): DeckComputedStats {
  const wordCount = words.length;
  let dueCount = 0;
  let masteredCount = 0;
  let totalCorrect = 0;
  let totalWrong = 0;

  for (const w of words) {
    if (w.nextReviewDate <= today) {
      dueCount += 1;
    }
    if (w.level >= 4) {
      masteredCount += 1;
    }
    totalCorrect += w.correctCount;
    totalWrong += w.wrongCount;
  }

  const totalAttempts = totalCorrect + totalWrong;
  const accuracy = totalAttempts === 0 ? 0 : Math.round((totalCorrect / totalAttempts) * 100);

  return {
    wordCount,
    dueCount,
    masteredCount,
    accuracy,
  };
}

export interface SortableDueWord {
  level: number;
  wrongCount: number;
}

/**
 * Sorts due words by: level ASC, wrongCount DESC, then random order within ties.
 */
export function sortDueWords<T extends SortableDueWord>(
  words: T[],
  rng: () => number = Math.random,
): T[] {
  const tagged = words.map((item) => ({
    item,
    tieBreaker: rng(),
  }));

  tagged.sort((a, b) => {
    if (a.item.level !== b.item.level) {
      return a.item.level - b.item.level;
    }
    if (a.item.wrongCount !== b.item.wrongCount) {
      return b.item.wrongCount - a.item.wrongCount;
    }
    return a.tieBreaker - b.tieBreaker;
  });

  return tagged.map((entry) => entry.item);
}
