import { Router } from 'express';
import type { PrismaClient } from '@prisma/client';
import { createAuthController } from '../controllers/auth.controller';
import { loginSchema, registerSchema, updateProfileSchema } from '../lib/schemas';
import { requireAuth } from '../middleware/auth';
import { validateBody } from '../middleware/validate';

export function createAuthRoutes(prisma: PrismaClient): Router {
  const router = Router();
  const controller = createAuthController(prisma);

  router.post('/register', validateBody(registerSchema), controller.register);
  router.post('/login', validateBody(loginSchema), controller.login);
  router.post('/refresh', controller.refresh);
  router.post('/logout', controller.logout);
  router.get('/session', controller.session);
  router.get('/me', requireAuth, controller.me);
  router.patch('/profile', requireAuth, validateBody(updateProfileSchema), controller.updateProfile);

  return router;
}
