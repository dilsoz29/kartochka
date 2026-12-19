import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { seedDatabaseIfEmpty } from '../prisma/seed';
import { createStandaloneBackendApp } from './app';
import { prisma } from './lib/prisma';

const PORT = Number(process.env.PORT ?? process.env.BACKEND_PORT ?? 4000);
const currentDir = path.dirname(fileURLToPath(import.meta.url));

function resolveInitSqlPath(): string {
  const candidates = [
    path.resolve(currentDir, '../prisma/init.sql'),
    path.resolve(currentDir, '../../prisma/init.sql'),
    path.resolve(process.cwd(), 'prisma/init.sql'),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  throw new Error('prisma/init.sql file not found');
}

async function ensureDatabaseReady(): Promise<void> {
  await prisma.$executeRawUnsafe('PRAGMA foreign_keys = ON;');
  const tables = await prisma.$queryRawUnsafe<Array<{ name: string }>>(
    "SELECT name FROM sqlite_master WHERE type='table' AND name='User';",
  );
  if (tables.length === 0) {
    const initSqlPath = resolveInitSqlPath();
    const statements = fs
      .readFileSync(initSqlPath, 'utf8')
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    for (const stmt of statements) {
      await prisma.$executeRawUnsafe(stmt);
    }
  }
}

async function start(): Promise<void> {
  await ensureDatabaseReady();
  await seedDatabaseIfEmpty();

  const app = createStandaloneBackendApp();
  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Kartochka API server running on http://localhost:${PORT}/api`);
  });

  const shutdown = async () => {
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => void shutdown());
  process.on('SIGTERM', () => void shutdown());
}

start().catch(async (err) => {
  console.error('Failed to start backend server:', err);
  await prisma.$disconnect();
  process.exit(1);
});
