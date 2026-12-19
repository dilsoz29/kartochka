import type { NextFunction, Request, Response } from 'express';
import type { PrismaClient } from '@prisma/client';
import * as authService from '../services/auth.service';
import { UnauthorizedError } from '../utils/errors';

const REFRESH_COOKIE_NAME = 'refreshToken';
const REFRESH_COOKIE_MAX_AGE_SEC = 7 * 24 * 60 * 60;

function buildCookieAttributes(req: Request): string {
  const forwardedProto = req.headers['x-forwarded-proto'];
  const isHttps =
    req.secure ||
    (typeof forwardedProto === 'string' && forwardedProto.split(',')[0]?.trim() === 'https');

  if (isHttps) {
    return 'HttpOnly; Secure; SameSite=None; Partitioned; Path=/api/auth';
  }
  return 'HttpOnly; SameSite=Lax; Path=/api/auth';
}

function setRefreshCookie(req: Request, res: Response, token: string): void {
  res.append(
    'Set-Cookie',
    `${REFRESH_COOKIE_NAME}=${encodeURIComponent(token)}; ${buildCookieAttributes(req)}; Max-Age=${REFRESH_COOKIE_MAX_AGE_SEC}`,
  );
}

function clearRefreshCookie(req: Request, res: Response): void {
  res.append(
    'Set-Cookie',
    `${REFRESH_COOKIE_NAME}=; ${buildCookieAttributes(req)}; Max-Age=0`,
  );
}

function assertCsrfIfCookieUsed(req: Request): void {
  const hasCookieToken = Boolean(req.cookies?.[REFRESH_COOKIE_NAME]);
  const hasBodyToken = Boolean(req.body?.refreshToken);
  if (!hasCookieToken || hasBodyToken) {
    return;
  }

  const hasCustomHeader = req.headers['x-requested-with'] === 'XMLHttpRequest';
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] || req.headers.host) as string | undefined;

  let originMatchesHost = false;
  if (origin && host) {
    try {
      originMatchesHost = new URL(origin).host === host;
    } catch {
      originMatchesHost = false;
    }
  }

  if (!hasCustomHeader && !originMatchesHost) {
    throw new UnauthorizedError("CSRF tekshiruvidan o'tmadi");
  }
}

export function createAuthController(prisma: PrismaClient) {
  return {
    register: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const result = await authService.registerUser(req.body, prisma);
        setRefreshCookie(req, res, result.refreshToken);
        res.status(201).json({ data: result });
      } catch (err) {
        next(err);
      }
    },

    login: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const result = await authService.loginUser(req.body, prisma);
        setRefreshCookie(req, res, result.refreshToken);
        res.status(200).json({ data: result });
      } catch (err) {
        next(err);
      }
    },

    refresh: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        assertCsrfIfCookieUsed(req);
        const rawRefreshToken =
          (req.body?.refreshToken as string | undefined) ||
          (req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined) ||
          '';

        if (!rawRefreshToken) {
          throw new UnauthorizedError('Refresh token taqdim etilmagan');
        }

        const result = await authService.rotateRefreshToken(rawRefreshToken, prisma);
        setRefreshCookie(req, res, result.refreshToken);
        res.status(200).json({ data: result });
      } catch (err) {
        next(err);
      }
    },

    logout: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        assertCsrfIfCookieUsed(req);
        const rawRefreshToken =
          (req.body?.refreshToken as string | undefined) ||
          (req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined) ||
          '';

        await authService.logoutRefreshToken(rawRefreshToken, prisma);
        clearRefreshCookie(req, res);
        res.status(204).send();
      } catch (err) {
        next(err);
      }
    },

    me: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        if (!req.user) {
          throw new UnauthorizedError();
        }
        const profile = await authService.getCurrentUserProfile(req.user.id, prisma);
        res.status(200).json({ data: profile });
      } catch (err) {
        next(err);
      }
    },

    updateProfile: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        if (!req.user) {
          throw new UnauthorizedError();
        }
        const updated = await authService.updateUserProfile(req.user.id, req.body, prisma);
        res.status(200).json({ data: updated });
      } catch (err) {
        next(err);
      }
    },

    session: (req: Request, res: Response): void => {
      const hasSession = Boolean(req.cookies?.[REFRESH_COOKIE_NAME]);
      res.status(200).json({ data: { hasSession } });
    },
  };
}
