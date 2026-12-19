import type { Deck, PrismaClient, Word } from '@prisma/client';
import { prisma as defaultPrisma } from '../lib/prisma';
import { getTashkentToday } from '../utils/date';
import { computeDeckStats, type DeckComputedStats } from '../utils/leitner';
import { NotFoundError } from '../utils/errors';

export interface DeckWithStats extends Deck, DeckComputedStats {}

export interface ListDecksParams {
  userId: number;
  page: number;
  limit: number;
  category?: string;
  q?: string;
  archived?: boolean;
}

export interface CreateDeckInput {
  title: string;
  description: string;
  category: string;
  color: string;
  dailyGoal?: number;
  reminderTime?: string;
}

export interface UpdateDeckInput {
  title?: string;
  description?: string;
  category?: string;
  color?: string;
  dailyGoal?: number;
  reminderTime?: string;
  isArchived?: boolean;
}

function formatDeckWithStats(deck: Deck & { words: Word[] }, today: string): DeckWithStats {
  const stats = computeDeckStats(deck.words, today);
  const { words: _words, ...deckBase } = deck;
  return {
    ...deckBase,
    ...stats,
  };
}

export async function listDecks(
  params: ListDecksParams,
  prisma: PrismaClient = defaultPrisma,
): Promise<{
  data: DeckWithStats[];
  meta: { page: number; limit: number; total: number };
}> {
  const today = getTashkentToday();
  const allDecks = await prisma.deck.findMany({
    where: {
      userId: params.userId,
      ...(params.archived !== undefined ? { isArchived: params.archived } : {}),
    },
    include: { words: true },
    orderBy: { createdAt: 'desc' },
  });

  const normalizedQ = params.q?.trim().toLowerCase() ?? '';
  const normalizedCategory = params.category?.trim() ?? '';

  const filtered = allDecks.filter((deck) => {
    if (normalizedCategory && deck.category !== normalizedCategory) {
      return false;
    }
    if (normalizedQ) {
      const hay = `${deck.title} ${deck.description} ${deck.category}`.toLowerCase();
      if (!hay.includes(normalizedQ)) {
        return false;
      }
    }
    return true;
  });

  const total = filtered.length;
  const start = (params.page - 1) * params.limit;
  const paginated = filtered.slice(start, start + params.limit);

  return {
    data: paginated.map((deck) => formatDeckWithStats(deck, today)),
    meta: {
      page: params.page,
      limit: params.limit,
      total,
    },
  };
}

export async function getDeckById(
  id: number,
  userId: number,
  prisma: PrismaClient = defaultPrisma,
): Promise<DeckWithStats> {
  const today = getTashkentToday();
  const deck = await prisma.deck.findFirst({
    where: { id, userId },
    include: { words: true },
  });

  if (!deck) {
    throw new NotFoundError(`ID=${id} bo'lgan deck topilmadi`);
  }

  return formatDeckWithStats(deck, today);
}

export async function createDeck(
  userId: number,
  input: CreateDeckInput,
  prisma: PrismaClient = defaultPrisma,
): Promise<DeckWithStats> {
  const today = getTashkentToday();
  const created = await prisma.deck.create({
    data: {
      userId,
      title: input.title,
      description: input.description,
      category: input.category,
      color: input.color,
      dailyGoal: input.dailyGoal ?? 15,
      reminderTime: input.reminderTime ?? '20:00',
    },
    include: { words: true },
  });

  return formatDeckWithStats(created, today);
}

export async function updateDeck(
  id: number,
  userId: number,
  input: UpdateDeckInput,
  prisma: PrismaClient = defaultPrisma,
): Promise<DeckWithStats> {
  const existing = await prisma.deck.findFirst({
    where: { id, userId },
    select: { id: true },
  });
  if (!existing) {
    throw new NotFoundError(`ID=${id} bo'lgan deck topilmadi`);
  }

  const today = getTashkentToday();
  const updated = await prisma.deck.update({
    where: { id },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.category !== undefined ? { category: input.category } : {}),
      ...(input.color !== undefined ? { color: input.color } : {}),
      ...(input.dailyGoal !== undefined ? { dailyGoal: input.dailyGoal } : {}),
      ...(input.reminderTime !== undefined ? { reminderTime: input.reminderTime } : {}),
      ...(input.isArchived !== undefined ? { isArchived: input.isArchived } : {}),
    },
    include: { words: true },
  });

  return formatDeckWithStats(updated, today);
}

export async function archiveDeck(
  id: number,
  userId: number,
  isArchived: boolean,
  prisma: PrismaClient = defaultPrisma,
): Promise<DeckWithStats> {
  return updateDeck(id, userId, { isArchived }, prisma);
}

export async function deleteDeck(
  id: number,
  userId: number,
  prisma: PrismaClient = defaultPrisma,
): Promise<void> {
  const existing = await prisma.deck.findFirst({
    where: { id, userId },
    select: { id: true },
  });
  if (!existing) {
    throw new NotFoundError(`ID=${id} bo'lgan deck topilmadi`);
  }

  await prisma.deck.delete({ where: { id } });
}
