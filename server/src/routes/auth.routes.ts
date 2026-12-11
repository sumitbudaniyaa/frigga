import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';
import * as authController from '../controllers/auth.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { loginBodySchema, registerBodySchema } from '../schemas/auth.schema.js';
import { ApiError } from '../utils/ApiError.js';

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip: () => env.NODE_ENV === 'test',
  handler: (_req, _res, next) => {
    next(ApiError.tooManyRequests('Too many authentication attempts, please try again later'));
  },
});

export const authRouter = Router();

authRouter.post(
  '/register',
  authLimiter,
  validate({ body: registerBodySchema }),
  authController.register,
);
authRouter.post('/login', authLimiter, validate({ body: loginBodySchema }), authController.login);
authRouter.get('/me', requireAuth, authController.me);
