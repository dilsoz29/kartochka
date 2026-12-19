import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PrismaClient } from '@prisma/client';

const currentDir = path.dirname(fileURLToPath(import.meta.url));

function resolveDefaultDbPath(): string {
  const candidates = [
    path.resolve(currentDir, '../prisma/dev.db'),
    path.resolve(currentDir, '../../prisma/dev.db'),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(path.dirname(candidate))) {
      return candidate;
    }
  }
  return path.resolve(process.cwd(), 'prisma/dev.db');
}

function ensureSqliteDirExists(databaseUrl: string): void {
  if (!databaseUrl.startsWith('file:')) return;
  const rawFilePath = databaseUrl.slice('file:'.length).split('?')[0];
  if (!rawFilePath || rawFilePath === ':memory:') return;

  const resolvedPath = path.isAbsolute(rawFilePath)
    ? rawFilePath
    : path.resolve(path.dirname(resolveDefaultDbPath()), rawFilePath);

  fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });
}

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = `file:${resolveDefaultDbPath()}`;
}

ensureSqliteDirExists(process.env.DATABASE_URL);

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}
