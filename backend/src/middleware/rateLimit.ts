import type { NextFunction, Request, Response } from 'express';
import { RateLimitError } from '../utils/errors';

export interface RateLimitOptions {
  windowMs?: number;
  maxRequests?: number;
}

interface BucketEntry {
  count: number;
  resetAt: number;
}

export function createRateLimiter(options: RateLimitOptions = {}) {
  const windowMs = options.windowMs ?? 60_000;
  const maxRequests = options.maxRequests ?? 200;
  const buckets = new Map<string, BucketEntry>();

  return (req: Request, res: Response, next: NextFunction): void => {
    const key = req.ip || req.socket.remoteAddress || 'global';
    const now = Date.now();

    if (buckets.size > 1000) {
      for (const [bucketKey, entry] of buckets) {
        if (entry.resetAt <= now) {
          buckets.delete(bucketKey);
        }
      }
    }

    const existing = buckets.get(key);

    if (!existing || existing.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      res.setHeader('X-RateLimit-Limit', String(maxRequests));
      res.setHeader('X-RateLimit-Remaining', String(Math.max(0, maxRequests - 1)));
      next();
      return;
    }

    existing.count += 1;
    const remaining = Math.max(0, maxRequests - existing.count);
    res.setHeader('X-RateLimit-Limit', String(maxRequests));
    res.setHeader('X-RateLimit-Remaining', String(remaining));

    if (existing.count > maxRequests) {
      const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSeconds));
      next(new RateLimitError());
      return;
    }

    next();
  };
}
