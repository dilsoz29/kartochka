import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Express } from 'express';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';
import { createStandaloneBackendApp } from '../../src/app';
import type { RateLimitOptions } from '../../src/middleware/rateLimit';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const INIT_SQL_PATH = path.resolve(currentDir, '../../prisma/init.sql');
const INIT_STATEMENTS = fs
  .readFileSync(INIT_SQL_PATH, 'utf8')
  .split(';')
  .map((stmt) => stmt.trim())
  .filter((stmt) => stmt.length > 0);

export interface TestContext {
  prisma: PrismaClient;
  app: Express;
  cleanup: () => Promise<void>;
}

export async function createTestContext(options: {
  rateLimit?: RateLimitOptions | false;
} = {}): Promise<TestContext> {
  const dbPath = path.join(
    os.tmpdir(),
    `flashcards_test_${crypto.randomUUID().replace(/-/g, '')}.db`,
  );
  const dbUrl = `file:${dbPath}`;

  const prisma = new PrismaClient({
    datasources: {
      db: { url: dbUrl },
    },
  });

  await prisma.$connect();
  await prisma.$executeRawUnsafe('PRAGMA foreign_keys = ON;');
  for (const stmt of INIT_STATEMENTS) {
    await prisma.$executeRawUnsafe(stmt);
  }

  const app = createStandaloneBackendApp({
    prisma,
    rateLimit: options.rateLimit ?? false,
  });

  const cleanup = async () => {
    await prisma.$disconnect();
    for (const suffix of ['', '-journal', '-wal', '-shm']) {
      try {
        fs.unlinkSync(`${dbPath}${suffix}`);
      } catch {
        // Ignore if file already absent
      }
    }
  };

  return { prisma, app, cleanup };
}

export async function registerTestUser(
  app: Express,
  overrides: Partial<{ email: string; name: string; password: string }> = {},
) {
  const unique = crypto.randomUUID().slice(0, 8);
  const email = overrides.email ?? `user_${unique}@test.uz`;
  const name = overrides.name ?? `Test User ${unique}`;
  const password = overrides.password ?? 'Secret123!';

  const res = await request(app)
    .post('/api/auth/register')
    .send({ email, name, password })
    .expect(201);

  return {
    user: res.body.data.user as { id: number; email: string; name: string },
    accessToken: res.body.data.accessToken as string,
    refreshToken: res.body.data.refreshToken as string,
    password,
  };
}
