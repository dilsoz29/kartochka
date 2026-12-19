import type { NextFunction, Request, Response } from 'express';
import type { PrismaClient } from '@prisma/client';
import { listDecksQuerySchema } from '../lib/schemas';
import { parsePositiveId, parseQuery } from '../middleware/validate';
import * as deckService from '../services/deck.service';
import { UnauthorizedError } from '../utils/errors';

export function createDeckController(prisma: PrismaClient) {
  return {
    getDecks: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        if (!req.user) throw new UnauthorizedError();
        const query = parseQuery(listDecksQuerySchema, req.query);
        const result = await deckService.listDecks(
          { ...query, userId: req.user.id },
          prisma,
        );
        res.status(200).json(result);
      } catch (err) {
        next(err);
      }
    },

    getDeckById: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        if (!req.user) throw new UnauthorizedError();
        const id = parsePositiveId(req.params.id, 'id');
        const deck = await deckService.getDeckById(id, req.user.id, prisma);
        res.status(200).json({ data: deck });
      } catch (err) {
        next(err);
      }
    },

    createDeck: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        if (!req.user) throw new UnauthorizedError();
        const deck = await deckService.createDeck(req.user.id, req.body, prisma);
        res.status(201).json({ data: deck });
      } catch (err) {
        next(err);
      }
    },

    updateDeck: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        if (!req.user) throw new UnauthorizedError();
        const id = parsePositiveId(req.params.id, 'id');
        const deck = await deckService.updateDeck(id, req.user.id, req.body, prisma);
        res.status(200).json({ data: deck });
      } catch (err) {
        next(err);
      }
    },

    archiveDeck: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        if (!req.user) throw new UnauthorizedError();
        const id = parsePositiveId(req.params.id, 'id');
        const deck = await deckService.archiveDeck(
          id,
          req.user.id,
          Boolean(req.body.isArchived),
          prisma,
        );
        res.status(200).json({ data: deck });
      } catch (err) {
        next(err);
      }
    },

    deleteDeck: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        if (!req.user) throw new UnauthorizedError();
        const id = parsePositiveId(req.params.id, 'id');
        await deckService.deleteDeck(id, req.user.id, prisma);
        res.status(204).send();
      } catch (err) {
        next(err);
      }
    },
  };
}
