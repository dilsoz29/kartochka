import { Router } from 'express';
import type { PrismaClient } from '@prisma/client';
import { createDeckController } from '../controllers/deck.controller';
import { createWordController } from '../controllers/word.controller';
import {
  archiveDeckSchema,
  bulkCreateWordsSchema,
  createDeckSchema,
  createWordSchema,
  updateDeckSchema,
} from '../lib/schemas';
import { requireAuth } from '../middleware/auth';
import { validateBody } from '../middleware/validate';

export function createDeckRoutes(prisma: PrismaClient): Router {
  const router = Router();
  const deckController = createDeckController(prisma);
  const wordController = createWordController(prisma);

  router.use(requireAuth);

  router.get('/', deckController.getDecks);
  router.get('/:id', deckController.getDeckById);
  router.post('/', validateBody(createDeckSchema), deckController.createDeck);
  router.put('/:id', validateBody(updateDeckSchema), deckController.updateDeck);
  router.patch('/:id/archive', validateBody(archiveDeckSchema), deckController.archiveDeck);
  router.delete('/:id', deckController.deleteDeck);

  router.get('/:deckId/words', wordController.getDeckWords);
  router.post('/:deckId/words', validateBody(createWordSchema), wordController.createWord);
  router.post(
    '/:deckId/words/bulk',
    validateBody(bulkCreateWordsSchema),
    wordController.bulkCreateWords,
  );

  return router;
}
