import type { RequestHandler } from 'express';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

export type JwtExpiresIn = NonNullable<SignOptions['expiresIn']>;

export function signToken(
  userId: string,
  expiresIn: JwtExpiresIn = env.JWT_EXPIRES_IN as JwtExpiresIn,
): string {
  return jwt.sign({ sub: userId }, env.JWT_SECRET, { expiresIn });
}

export const requireAuth: RequestHandler = (req, _res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw ApiError.unauthorized('Authentication required', 'UNAUTHORIZED');
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    throw ApiError.unauthorized('Authentication required', 'UNAUTHORIZED');
  }

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    if (
      typeof decoded === 'string' ||
      typeof decoded.sub !== 'string' ||
      decoded.sub.length === 0
    ) {
      throw ApiError.unauthorized('Invalid authentication token', 'INVALID_TOKEN');
    }
    req.userId = decoded.sub;
    next();
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }
    if (err instanceof jwt.TokenExpiredError) {
      throw ApiError.unauthorized('Authentication token has expired', 'TOKEN_EXPIRED');
    }
    throw ApiError.unauthorized('Invalid authentication token', 'INVALID_TOKEN');
  }
};
