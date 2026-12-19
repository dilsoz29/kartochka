import type { Prisma, PrismaClient, Word } from '@prisma/client';
import { prisma as defaultPrisma } from '../lib/prisma';
import { getTashkentToday } from '../utils/date';
import { calculateNextReview, sortDueWords, type ReviewResult } from '../utils/leitner';
import { ConflictError, NotFoundError } from '../utils/errors';

export interface ListWordsParams {
  deckId: number;
  userId: number;
  q?: string;
  level?: number;
  due?: boolean;
  page: number;
  limit: number;
}

export interface CreateWordInput {
  term: string;
  translation: string;
  example: string;
}

export interface UpdateWordInput {
  term?: string;
  translation?: string;
  example?: string;
  level?: number;
}

async function ensureDeckOwnedByUser(
  deckId: number,
  userId: number,
  prisma: PrismaClient | Prisma.TransactionClient,
): Promise<void> {
  const deck = await prisma.deck.findFirst({
    where: { id: deckId, userId },
    select: { id: true },
  });
  if (!deck) {
    throw new NotFoundError(`ID=${deckId} bo'lgan deck topilmadi`);
  }
}

async function ensureTermUniqueInDeck(
  deckId: number,
  term: string,
  prisma: PrismaClient | Prisma.TransactionClient,
  excludeWordId?: number,
): Promise<void> {
  const wordsInDeck = await prisma.word.findMany({
    where: { deckId },
    select: { id: true, term: true },
  });

  const normalizedTerm = term.trim().toLowerCase();
  const duplicate = wordsInDeck.find(
    (w) => w.term.toLowerCase() === normalizedTerm && w.id !== excludeWordId,
  );

  if (duplicate) {
    throw new ConflictError(`Bu deckda "${term}" so'zi allaqachon mavjud`, [
      { field: 'term', message: "Bir deck ichida so'z takrorlanmasligi kerak" },
    ]);
  }
}

export async function listWordsByDeck(
  params: ListWordsParams,
  prisma: PrismaClient = defaultPrisma,
): Promise<{
  data: Word[];
  meta: { page: number; limit: number; total: number };
}> {
  await ensureDeckOwnedByUser(params.deckId, params.userId, prisma);

  const today = getTashkentToday();
  const words = await prisma.word.findMany({
    where: {
      deckId: params.deckId,
      ...(params.level !== undefined ? { level: params.level } : {}),
      ...(params.due ? { nextReviewDate: { lte: today } } : {}),
    },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
  });

  const query = params.q?.trim().toLowerCase() ?? '';
  const searched = query
    ? words.filter(
        (w) =>
          w.term.toLowerCase().includes(query) ||
          w.translation.toLowerCase().includes(query) ||
          w.example.toLowerCase().includes(query),
      )
    : words;

  const ordered = params.due ? sortDueWords(searched) : searched;

  const total = ordered.length;
  const start = (params.page - 1) * params.limit;
  const paginated = ordered.slice(start, start + params.limit);

  return {
    data: paginated,
    meta: {
      page: params.page,
      limit: params.limit,
      total,
    },
  };
}

export async function createWord(
  deckId: number,
  userId: number,
  input: CreateWordInput,
  prisma: PrismaClient = defaultPrisma,
): Promise<Word> {
  await ensureDeckOwnedByUser(deckId, userId, prisma);
  await ensureTermUniqueInDeck(deckId, input.term, prisma);

  const today = getTashkentToday();
  return prisma.word.create({
    data: {
      deckId,
      term: input.term,
      translation: input.translation,
      example: input.example,
      level: 0,
      correctCount: 0,
      wrongCount: 0,
      nextReviewDate: today,
    },
  });
}

/**
 * Atomically inserts a batch of words into a deck.
 * If any word duplicates an existing word in the deck (case-insensitive) or another item
 * in the same batch, the entire transaction is rolled back and 409 CONFLICT is returned.
 */
export async function bulkCreateWords(
  deckId: number,
  userId: number,
  items: CreateWordInput[],
  prisma: PrismaClient = defaultPrisma,
): Promise<Word[]> {
  await ensureDeckOwnedByUser(deckId, userId, prisma);

  const today = getTashkentToday();

  return prisma.$transaction(async (tx) => {
    const existingWords = await tx.word.findMany({
      where: { deckId },
      select: { term: true },
    });

    const existingSet = new Set(existingWords.map((w) => w.term.toLowerCase()));
    const batchSet = new Set<string>();
    const duplicateTerms: string[] = [];

    for (const item of items) {
      const norm = item.term.trim().toLowerCase();
      if (existingSet.has(norm) || batchSet.has(norm)) {
        duplicateTerms.push(item.term);
      }
      batchSet.add(norm);
    }

    if (duplicateTerms.length > 0) {
      throw new ConflictError(
        `To'plamda takrorlangan so'zlar bor: ${duplicateTerms.join(', ')}`,
        duplicateTerms.map((term) => ({
          field: 'term',
          message: `"${term}" so'zi takrorlangan, tranzaksiya bekor qilindi`,
        })),
      );
    }

    const created: Word[] = [];
    for (const item of items) {
      const row = await tx.word.create({
        data: {
          deckId,
          term: item.term,
          translation: item.translation,
          example: item.example,
          level: 0,
          correctCount: 0,
          wrongCount: 0,
          nextReviewDate: today,
        },
      });
      created.push(row);
    }

    return created;
  });
}

export async function updateWord(
  id: number,
  userId: number,
  input: UpdateWordInput,
  prisma: PrismaClient = defaultPrisma,
): Promise<Word> {
  const existing = await prisma.word.findFirst({
    where: { id, deck: { userId } },
  });
  if (!existing) {
    throw new NotFoundError(`ID=${id} bo'lgan so'z topilmadi`);
  }

  if (input.term !== undefined) {
    await ensureTermUniqueInDeck(existing.deckId, input.term, prisma, id);
  }

  return prisma.word.update({
    where: { id },
    data: {
      ...(input.term !== undefined ? { term: input.term } : {}),
      ...(input.translation !== undefined ? { translation: input.translation } : {}),
      ...(input.example !== undefined ? { example: input.example } : {}),
      ...(input.level !== undefined ? { level: input.level } : {}),
    },
  });
}

export async function deleteWord(
  id: number,
  userId: number,
  prisma: PrismaClient = defaultPrisma,
): Promise<void> {
  const existing = await prisma.word.findFirst({
    where: { id, deck: { userId } },
    select: { id: true },
  });
  if (!existing) {
    throw new NotFoundError(`ID=${id} bo'lgan so'z topilmadi`);
  }

  await prisma.word.delete({ where: { id } });
}

export async function reviewWord(
  id: number,
  userId: number,
  result: ReviewResult,
  prisma: PrismaClient = defaultPrisma,
): Promise<Word> {
  const existing = await prisma.word.findFirst({
    where: { id, deck: { userId } },
  });
  if (!existing) {
    throw new NotFoundError(`ID=${id} bo'lgan so'z topilmadi`);
  }

  const today = getTashkentToday();
  const next = calculateNextReview({
    currentLevel: existing.level,
    correctCount: existing.correctCount,
    wrongCount: existing.wrongCount,
    result,
    today,
  });

  return prisma.$transaction(async (tx) => {
    const updatedWord = await tx.word.update({
      where: { id },
      data: {
        level: next.level,
        correctCount: next.correctCount,
        wrongCount: next.wrongCount,
        nextReviewDate: next.nextReviewDate,
        lastReviewedAt: new Date(),
      },
    });

    await tx.review.create({
      data: {
        wordId: id,
        userId,
        result,
        previousLevel: existing.level,
        newLevel: next.level,
        reviewedDate: today,
      },
    });

    return updatedWord;
  });
}
