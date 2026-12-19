import crypto from 'node:crypto';
import type { PrismaClient } from '@prisma/client';
import { prisma as defaultPrisma } from '../lib/prisma';
import {
  hashPassword,
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyPassword,
  verifyRefreshToken,
} from '../utils/auth';
import { ConflictError, NotFoundError, UnauthorizedError } from '../utils/errors';
import { calculateStreak } from '../utils/streak';

export interface PublicUser {
  id: number;
  email: string;
  name: string;
  reminderTime: string;
  remindersEnabled: boolean;
  createdAt: Date;
}

export interface AuthResponse {
  user: PublicUser;
  accessToken: string;
  refreshToken: string;
}

const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const PUBLIC_USER_SELECT = {
  id: true,
  email: true,
  name: true,
  reminderTime: true,
  remindersEnabled: true,
  createdAt: true,
} as const;

export async function registerUser(
  input: { email: string; name: string; password: string },
  prisma: PrismaClient = defaultPrisma,
): Promise<AuthResponse> {
  const existing = await prisma.user.findUnique({
    where: { email: input.email },
    select: { id: true },
  });

  if (existing) {
    throw new ConflictError(`"${input.email}" elektron pochtasi bilan hisob allaqachon mavjud`, [
      { field: 'email', message: 'Bu email band' },
    ]);
  }

  const passwordHash = hashPassword(input.password);
  const familyId = crypto.randomUUID();

  const user = await prisma.user.create({
    data: {
      email: input.email,
      name: input.name,
      passwordHash,
    },
    select: PUBLIC_USER_SELECT,
  });

  const accessToken = signAccessToken(user.id, user.email);
  const refreshToken = signRefreshToken(user.id, familyId);

  await prisma.refreshToken.create({
    data: {
      tokenHash: hashToken(refreshToken),
      familyId,
      userId: user.id,
      expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
    },
  });

  return { user, accessToken, refreshToken };
}

export async function loginUser(
  input: { email: string; password: string },
  prisma: PrismaClient = defaultPrisma,
): Promise<AuthResponse> {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
  });

  if (!user || !verifyPassword(input.password, user.passwordHash)) {
    throw new UnauthorizedError("Email yoki parol noto'g'ri");
  }

  const familyId = crypto.randomUUID();
  const accessToken = signAccessToken(user.id, user.email);
  const refreshToken = signRefreshToken(user.id, familyId);

  await prisma.refreshToken.create({
    data: {
      tokenHash: hashToken(refreshToken),
      familyId,
      userId: user.id,
      expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
    },
  });

  return {
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      reminderTime: user.reminderTime,
      remindersEnabled: user.remindersEnabled,
      createdAt: user.createdAt,
    },
    accessToken,
    refreshToken,
  };
}

export async function rotateRefreshToken(
  rawRefreshToken: string,
  prisma: PrismaClient = defaultPrisma,
): Promise<AuthResponse> {
  const payload = verifyRefreshToken(rawRefreshToken);
  if (!payload) {
    throw new UnauthorizedError('Refresh token yaroqsiz yoki muddati tugagan');
  }

  const tokenHash = hashToken(rawRefreshToken);
  const stored = await prisma.refreshToken.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

  if (!stored) {
    throw new UnauthorizedError('Refresh token topilmadi');
  }

  if (stored.revokedAt !== null) {
    await prisma.refreshToken.updateMany({
      where: { familyId: stored.familyId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    throw new UnauthorizedError('Refresh token allaqachon ishlatilgan yoki bekor qilingan');
  }

  if (stored.expiresAt <= new Date()) {
    throw new UnauthorizedError('Refresh token muddati tugagan');
  }

  const newAccessToken = signAccessToken(stored.user.id, stored.user.email);
  const newRefreshToken = signRefreshToken(stored.user.id, stored.familyId);
  const newHash = hashToken(newRefreshToken);

  await prisma.$transaction(async (tx) => {
    await tx.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date() },
    });
    await tx.refreshToken.create({
      data: {
        tokenHash: newHash,
        familyId: stored.familyId,
        userId: stored.user.id,
        expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
      },
    });
  });

  return {
    user: {
      id: stored.user.id,
      email: stored.user.email,
      name: stored.user.name,
      reminderTime: stored.user.reminderTime,
      remindersEnabled: stored.user.remindersEnabled,
      createdAt: stored.user.createdAt,
    },
    accessToken: newAccessToken,
    refreshToken: newRefreshToken,
  };
}

export async function logoutRefreshToken(
  rawRefreshToken: string,
  prisma: PrismaClient = defaultPrisma,
): Promise<void> {
  if (!rawRefreshToken) return;
  const tokenHash = hashToken(rawRefreshToken);
  await prisma.refreshToken.updateMany({
    where: { tokenHash, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function getCurrentUserProfile(
  userId: number,
  prisma: PrismaClient = defaultPrisma,
): Promise<{ user: PublicUser; streak: number }> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: PUBLIC_USER_SELECT,
  });

  if (!user) {
    throw new NotFoundError('Foydalanuvchi topilmadi');
  }

  const reviews = await prisma.review.findMany({
    where: { userId },
    select: { reviewedDate: true },
  });

  const streak = calculateStreak(reviews.map((r) => r.reviewedDate));
  return { user, streak };
}

export async function updateUserProfile(
  userId: number,
  input: { name?: string; reminderTime?: string; remindersEnabled?: boolean },
  prisma: PrismaClient = defaultPrisma,
): Promise<{ user: PublicUser }> {
  const existing = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true },
  });
  if (!existing) {
    throw new NotFoundError('Foydalanuvchi topilmadi');
  }

  const user = await prisma.user.update({
    where: { id: userId },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.reminderTime !== undefined ? { reminderTime: input.reminderTime } : {}),
      ...(input.remindersEnabled !== undefined
        ? { remindersEnabled: input.remindersEnabled }
        : {}),
    },
    select: PUBLIC_USER_SELECT,
  });

  return { user };
}
