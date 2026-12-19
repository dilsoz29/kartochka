import type { NextFunction, Request, Response } from 'express';
import type { ZodType } from 'zod';
import { positiveIntParamSchema } from '../lib/schemas';
import { ValidationError } from '../utils/errors';

export function parsePositiveId(rawValue: string | string[] | undefined, fieldName = 'id'): number {
  const value = Array.isArray(rawValue) ? rawValue[0] : rawValue;
  const parsed = positiveIntParamSchema.safeParse(value);
  if (!parsed.success) {
    throw new ValidationError("So'rov parametri noto'g'ri formatda", [
      {
        field: fieldName,
        message: parsed.error.issues[0]?.message ?? `${fieldName} musbat butun son bo'lishi kerak`,
      },
    ]);
  }
  return parsed.data;
}

export function validateBody<T>(schema: ZodType<T>) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const parsed = schema.safeParse(req.body ?? {});
    if (!parsed.success) {
      const details = parsed.error.issues.map((issue) => ({
        field: issue.path.join('.') || undefined,
        message: issue.message,
      }));
      next(new ValidationError("Kiritilgan ma'lumotlar tekshiruvdan o'tmadi", details));
      return;
    }
    req.body = parsed.data;
    next();
  };
}

export function parseQuery<T>(schema: ZodType<T>, rawQuery: unknown): T {
  const parsed = schema.safeParse(rawQuery);
  if (!parsed.success) {
    const details = parsed.error.issues.map((issue) => ({
      field: issue.path.join('.') || undefined,
      message: issue.message,
    }));
    throw new ValidationError("So'rov filtrlari noto'g'ri", details);
  }
  return parsed.data;
}
