import { Router } from 'express';
import type { PrismaClient } from '@prisma/client';
import { createReminderController } from '../controllers/reminder.controller';
import { requireAuth } from '../middleware/auth';

export function createReminderRoutes(prisma: PrismaClient): Router {
  const router = Router();
  const controller = createReminderController(prisma);

  router.use(requireAuth);
  router.get('/', controller.listReminders);
  router.patch('/:id/read', controller.markAsRead);

  return router;
}
