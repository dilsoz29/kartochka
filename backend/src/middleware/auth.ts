import type { NextFunction, Request, Response } from 'express';
import { verifyAccessToken } from '../utils/auth';
import { UnauthorizedError } from '../utils/errors';

export interface AuthenticatedUser {
  id: number;
  email: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    next(new UnauthorizedError("Kirish tokeni taqdim etilmagan"));
    return;
  }

  const token = header.slice('Bearer '.length).trim();
  if (!token) {
    next(new UnauthorizedError("Kirish tokeni bo'sh"));
    return;
  }

  const payload = verifyAccessToken(token);
  if (!payload) {
    next(new UnauthorizedError("Kirish tokeni yaroqsiz yoki muddati tugagan"));
    return;
  }

  req.user = {
    id: payload.sub,
    email: payload.email,
  };
  next();
}
