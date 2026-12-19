import { Router } from 'express';
import type { PrismaClient } from '@prisma/client';
import { createWordController } from '../controllers/word.controller';
import { reviewWordSchema, updateWordSchema } from '../lib/schemas';
import { requireAuth } from '../middleware/auth';
import { validateBody } from '../middleware/validate';

export function createWordRoutes(prisma: PrismaClient): Router {
  const router = Router();
  const wordController = createWordController(prisma);

  router.use(requireAuth);

  router.put('/:id', validateBody(updateWordSchema), wordController.updateWord);
  router.delete('/:id', wordController.deleteWord);
  router.post('/:id/review', validateBody(reviewWordSchema), wordController.reviewWord);

  return router;
}
