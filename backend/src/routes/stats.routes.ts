import { Router } from 'express';
import type { PrismaClient } from '@prisma/client';
import { createStatsController } from '../controllers/stats.controller';
import { requireAuth } from '../middleware/auth';

export function createStatsRoutes(prisma: PrismaClient): Router {
  const router = Router();
  const controller = createStatsController(prisma);

  router.use(requireAuth);
  router.get('/', controller.getStats);

  return router;
}
