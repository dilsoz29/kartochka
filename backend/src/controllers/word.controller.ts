import type { NextFunction, Request, Response } from 'express';
import type { PrismaClient } from '@prisma/client';
import { listWordsQuerySchema } from '../lib/schemas';
import { parsePositiveId, parseQuery } from '../middleware/validate';
import * as wordService from '../services/word.service';
import { UnauthorizedError } from '../utils/errors';

export function createWordController(prisma: PrismaClient) {
  return {
    getDeckWords: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        if (!req.user) throw new UnauthorizedError();
        const deckId = parsePositiveId(req.params.deckId, 'deckId');
        const query = parseQuery(listWordsQuerySchema, req.query);
        const result = await wordService.listWordsByDeck(
          {
            deckId,
            userId: req.user.id,
            ...query,
          },
          prisma,
        );
        res.status(200).json(result);
      } catch (err) {
        next(err);
      }
    },

    createWord: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        if (!req.user) throw new UnauthorizedError();
        const deckId = parsePositiveId(req.params.deckId, 'deckId');
        const word = await wordService.createWord(deckId, req.user.id, req.body, prisma);
        res.status(201).json({ data: word });
      } catch (err) {
        next(err);
      }
    },

    bulkCreateWords: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        if (!req.user) throw new UnauthorizedError();
        const deckId = parsePositiveId(req.params.deckId, 'deckId');
        const created = await wordService.bulkCreateWords(
          deckId,
          req.user.id,
          req.body.words,
          prisma,
        );
        res.status(201).json({
          data: created,
          meta: { page: 1, limit: created.length, total: created.length },
        });
      } catch (err) {
        next(err);
      }
    },

    updateWord: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        if (!req.user) throw new UnauthorizedError();
        const id = parsePositiveId(req.params.id, 'id');
        const word = await wordService.updateWord(id, req.user.id, req.body, prisma);
        res.status(200).json({ data: word });
      } catch (err) {
        next(err);
      }
    },

    deleteWord: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        if (!req.user) throw new UnauthorizedError();
        const id = parsePositiveId(req.params.id, 'id');
        await wordService.deleteWord(id, req.user.id, prisma);
        res.status(204).send();
      } catch (err) {
        next(err);
      }
    },

    reviewWord: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        if (!req.user) throw new UnauthorizedError();
        const id = parsePositiveId(req.params.id, 'id');
        const word = await wordService.reviewWord(id, req.user.id, req.body.result, prisma);
        res.status(200).json({ data: word });
      } catch (err) {
        next(err);
      }
    },
  };
}
