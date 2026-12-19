import cors from 'cors';
import cookieParser from 'cookie-parser';
import express, { type Express } from 'express';
import type { PrismaClient } from '@prisma/client';
import { prisma as defaultPrisma } from './lib/prisma';
import { errorHandler } from './middleware/errorHandler';
import { createRateLimiter, type RateLimitOptions } from './middleware/rateLimit';
import { createAuthRoutes } from './routes/auth.routes';
import { createDeckRoutes } from './routes/deck.routes';
import { createReminderRoutes } from './routes/reminder.routes';
import { createStatsRoutes } from './routes/stats.routes';
import { createWordRoutes } from './routes/word.routes';
import { NotFoundError } from './utils/errors';

export interface CreateAppOptions {
  prisma?: PrismaClient;
  rateLimit?: RateLimitOptions | false;
  corsOrigins?: string[];
}

const DEFAULT_CORS_ORIGINS = [
  'https://kartochka-web.onrender.com',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:8081',
  'http://localhost:19006',
];

function normalizeOrigin(origin: string): string {
  return origin.trim().replace(/\/+$/, '');
}

function resolveAllowedOrigins(customOrigins?: string[]): string[] {
  if (customOrigins) return customOrigins.map(normalizeOrigin).filter(Boolean);
  const envOrigins = process.env.CORS_ORIGINS;
  const list = envOrigins
    ? envOrigins.split(',').map(normalizeOrigin).filter(Boolean)
    : [...DEFAULT_CORS_ORIGINS];

  const renderWebHost = process.env.CORS_ORIGIN_HOST?.trim();
  if (renderWebHost) {
    const origin = renderWebHost.startsWith('http')
      ? normalizeOrigin(renderWebHost)
      : `https://${normalizeOrigin(renderWebHost)}`;
    if (!list.includes(origin)) {
      list.push(origin);
    }
  }
  return list;
}

export function createApiRouter(options: CreateAppOptions = {}): express.Router {
  const prismaClient = options.prisma ?? defaultPrisma;
  const allowedOrigins = resolveAllowedOrigins(options.corsOrigins);
  const apiRouter = express.Router();

  apiRouter.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(null, false);
      },
      credentials: true,
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    }),
  );

  apiRouter.get('/health', (_req, res) => {
    res.status(200).json({
      data: {
        status: 'ok',
        timestamp: new Date().toISOString(),
      },
    });
  });

  if (options.rateLimit !== false) {
    apiRouter.use(createRateLimiter(options.rateLimit));
  }

  apiRouter.use(cookieParser());
  apiRouter.use(express.json({ limit: '1mb' }));

  apiRouter.use('/auth', createAuthRoutes(prismaClient));
  apiRouter.use('/decks', createDeckRoutes(prismaClient));
  apiRouter.use('/words', createWordRoutes(prismaClient));
  apiRouter.use('/stats', createStatsRoutes(prismaClient));
  apiRouter.use('/reminders', createReminderRoutes(prismaClient));

  apiRouter.use((_req, _res, next) => {
    next(new NotFoundError("API yo'li topilmadi"));
  });

  apiRouter.use(errorHandler);
  return apiRouter;
}

export function createStandaloneBackendApp(options: CreateAppOptions = {}): Express {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.get('/', (_req, res) => {
    res.status(200).json({ data: { service: 'kartochka-api', status: 'ok' } });
  });
  app.use('/api', createApiRouter(options));
  return app;
}
