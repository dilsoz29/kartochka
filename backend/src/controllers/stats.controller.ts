import type { NextFunction, Request, Response } from 'express';
import type { PrismaClient } from '@prisma/client';
import * as statsService from '../services/stats.service';
import { UnauthorizedError } from '../utils/errors';

export function createStatsController(prisma: PrismaClient) {
  return {
    getStats: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        if (!req.user) {
          throw new UnauthorizedError();
        }
        const stats = await statsService.getDashboardStats(req.user.id, prisma);
        res.status(200).json({ data: stats });
      } catch (err) {
        next(err);
      }
    },
  };
}
