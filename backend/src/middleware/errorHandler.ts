import type { NextFunction, Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { AppError } from '../utils/errors';

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        ...(err.details ? { details: err.details } : {}),
      },
    });
    return;
  }

  if (err instanceof SyntaxError && 'status' in err && (err as { status?: number }).status === 400) {
    res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: "JSON formati noto'g'ri yuborildi",
        details: [{ message: "So'rov tanasi yaroqli JSON bo'lishi kerak" }],
      },
    });
    return;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      res.status(409).json({
        error: {
          code: 'CONFLICT',
          message: "Bunday ma'lumot allaqachon mavjud",
          details: [{ message: 'Unikallik cheklovi buzildi' }],
        },
      });
      return;
    }
    if (err.code === 'P2025') {
      res.status(404).json({
        error: {
          code: 'NOT_FOUND',
          message: "So'ralgan ma'lumot topilmadi",
        },
      });
      return;
    }
  }

  console.error('Unhandled API error:', err);
  res.status(500).json({
    error: {
      code: 'INTERNAL',
      message: 'Serverda kutilmagan xatolik yuz berdi',
    },
  });
}
