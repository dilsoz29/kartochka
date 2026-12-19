import type { PrismaClient, Reminder } from '@prisma/client';
import { prisma as defaultPrisma } from '../lib/prisma';
import { getTashkentToday } from '../utils/date';
import { NotFoundError } from '../utils/errors';

export async function listReminders(
  userId: number,
  prisma: PrismaClient = defaultPrisma,
): Promise<{ data: Reminder[]; meta: { unreadCount: number; total: number } }> {
  const today = getTashkentToday();

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { remindersEnabled: true, reminderTime: true },
  });

  if (user?.remindersEnabled) {
    const dueDecks = await prisma.deck.findMany({
      where: { userId, isArchived: false },
      include: {
        words: {
          where: { nextReviewDate: { lte: today } },
          select: { id: true },
        },
      },
    });

    const totalDue = dueDecks.reduce((acc, d) => acc + d.words.length, 0);
    if (totalDue > 0) {
      const existingToday = await prisma.reminder.findFirst({
        where: { userId, dueDate: today },
        select: { id: true },
      });

      if (!existingToday) {
        const topDeck = dueDecks.find((d) => d.words.length > 0);
        await prisma.reminder.create({
          data: {
            userId,
            title: `Bugungi takrorlash vaqti (${user.reminderTime})`,
            message: `Sizda bugun takrorlash uchun ${totalDue} ta so'z navbatda turibdi.`,
            deckId: topDeck?.id ?? null,
            dueDate: today,
          },
        });
      }
    }
  }

  const reminders = await prisma.reminder.findMany({
    where: { userId },
    orderBy: [{ isRead: 'asc' }, { createdAt: 'desc' }],
    take: 50,
  });

  const unreadCount = reminders.filter((r) => !r.isRead).length;

  return {
    data: reminders,
    meta: {
      unreadCount,
      total: reminders.length,
    },
  };
}

export async function markReminderAsRead(
  id: number,
  userId: number,
  prisma: PrismaClient = defaultPrisma,
): Promise<Reminder> {
  const existing = await prisma.reminder.findFirst({
    where: { id, userId },
  });
  if (!existing) {
    throw new NotFoundError(`ID=${id} bo'lgan eslatma topilmadi`);
  }

  return prisma.reminder.update({
    where: { id },
    data: { isRead: true },
  });
}
