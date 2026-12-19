import type { NextFunction, Request, Response } from 'express';
import type { PrismaClient } from '@prisma/client';
import { parsePositiveId } from '../middleware/validate';
import * as reminderService from '../services/reminder.service';
import { UnauthorizedError } from '../utils/errors';

export function createReminderController(prisma: PrismaClient) {
  return {
    listReminders: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        if (!req.user) {
          throw new UnauthorizedError();
        }
        const result = await reminderService.listReminders(req.user.id, prisma);
        res.status(200).json(result);
      } catch (err) {
        next(err);
      }
    },

    markAsRead: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        if (!req.user) {
          throw new UnauthorizedError();
        }
        const id = parsePositiveId(req.params.id, 'id');
        const reminder = await reminderService.markReminderAsRead(id, req.user.id, prisma);
        res.status(200).json({ data: reminder });
      } catch (err) {
        next(err);
      }
    },
  };
}
