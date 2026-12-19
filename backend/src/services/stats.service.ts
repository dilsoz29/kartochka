import type { PrismaClient } from '@prisma/client';
import { prisma as defaultPrisma } from '../lib/prisma';
import { addDaysToDateString, getTashkentToday } from '../utils/date';
import { computeDeckStats } from '../utils/leitner';
import { calculateStreak } from '../utils/streak';

const UZ_SHORT_DAYS = ['Yak', 'Dush', 'Sesh', 'Chor', 'Pay', 'Jum', 'Shan'] as const;

function getShortDayLabel(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const utcDay = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return UZ_SHORT_DAYS[utcDay] ?? dateStr;
}

export interface DashboardStatsResponse {
  todayReviewed: number;
  todayGoal: number;
  streak: number;
  totalWords: number;
  totalDue: number;
  totalMastered: number;
  averageAccuracy: number;
  weekly: Array<{
    date: string;
    label: string;
    count: number;
    known: number;
    unknown: number;
  }>;
  levelDistribution: Array<{
    level: number;
    count: number;
  }>;
  decks: Array<{
    id: number;
    title: string;
    color: string;
    category: string;
    wordCount: number;
    masteredCount: number;
    masteryPercent: number;
    accuracy: number;
  }>;
}

export async function getDashboardStats(
  userId: number,
  prisma: PrismaClient = defaultPrisma,
): Promise<DashboardStatsResponse> {
  const today = getTashkentToday();

  const [decks, reviews] = await Promise.all([
    prisma.deck.findMany({
      where: { userId, isArchived: false },
      include: { words: true },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.review.findMany({
      where: { userId },
      select: { reviewedDate: true, result: true },
    }),
  ]);

  let totalWords = 0;
  let totalDue = 0;
  let totalMastered = 0;
  let todayGoal = 0;
  const levelCounts = [0, 0, 0, 0, 0, 0];

  const deckSummaries = decks.map((deck) => {
    const stats = computeDeckStats(deck.words, today);
    totalWords += stats.wordCount;
    totalDue += stats.dueCount;
    totalMastered += stats.masteredCount;
    todayGoal += deck.dailyGoal;

    for (const word of deck.words) {
      const idx = Math.min(Math.max(word.level, 0), 5);
      levelCounts[idx] += 1;
    }

    const masteryPercent =
      stats.wordCount === 0 ? 0 : Math.round((stats.masteredCount / stats.wordCount) * 100);

    return {
      id: deck.id,
      title: deck.title,
      color: deck.color,
      category: deck.category,
      wordCount: stats.wordCount,
      masteredCount: stats.masteredCount,
      masteryPercent,
      accuracy: stats.accuracy,
    };
  });

  const averageAccuracy =
    deckSummaries.length === 0
      ? 0
      : Math.round(
          deckSummaries.reduce((acc, item) => acc + item.accuracy, 0) / deckSummaries.length,
        );

  const reviewByDate = new Map<string, { known: number; unknown: number }>();
  for (const r of reviews) {
    const bucket = reviewByDate.get(r.reviewedDate) ?? { known: 0, unknown: 0 };
    if (r.result === 'known') bucket.known += 1;
    else bucket.unknown += 1;
    reviewByDate.set(r.reviewedDate, bucket);
  }

  const todayBucket = reviewByDate.get(today) ?? { known: 0, unknown: 0 };
  const todayReviewed = todayBucket.known + todayBucket.unknown;

  const weekly: DashboardStatsResponse['weekly'] = [];
  for (let offset = -6; offset <= 0; offset += 1) {
    const date = addDaysToDateString(today, offset);
    const bucket = reviewByDate.get(date) ?? { known: 0, unknown: 0 };
    weekly.push({
      date,
      label: getShortDayLabel(date),
      count: bucket.known + bucket.unknown,
      known: bucket.known,
      unknown: bucket.unknown,
    });
  }

  const streak = calculateStreak(
    reviews.map((r) => r.reviewedDate),
    today,
  );

  return {
    todayReviewed,
    todayGoal: todayGoal > 0 ? todayGoal : 15,
    streak,
    totalWords,
    totalDue,
    totalMastered,
    averageAccuracy,
    weekly,
    levelDistribution: levelCounts.map((count, level) => ({ level, count })),
    decks: deckSummaries,
  };
}
