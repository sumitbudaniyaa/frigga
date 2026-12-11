import type { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { env } from '../src/config/env.js';
import { errorHandler, notFound } from '../src/middleware/errorHandler.js';
import { ApiError } from '../src/utils/ApiError.js';

function createMockResponse() {
  const json = vi.fn();
  const status = vi.fn(() => ({ json }));
  return {
    res: { status, json } as unknown as Response,
    status,
    json,
  };
}

const mockReq = {
  method: 'GET',
  originalUrl: '/api/test',
} as Request;

const noopNext: NextFunction = vi.fn();

describe('notFound middleware', () => {
  it('forwards an ApiError(404) with ROUTE_NOT_FOUND code', () => {
    const next = vi.fn();
    notFound(mockReq, {} as Response, next);

    const err = next.mock.calls[0]?.[0] as ApiError;
    expect(err).toBeInstanceOf(ApiError);
    expect(err.statusCode).toBe(404);
    expect(err.code).toBe('ROUTE_NOT_FOUND');
  });
});

describe('errorHandler middleware', () => {
  it('maps ApiError with details to its statusCode and error envelope', () => {
    const { res, status, json } = createMockResponse();
    const err = ApiError.badRequest('Validation failed', { company: 'Company is required' });

    errorHandler(err, mockReq, res, noopNext);

    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        details: { company: 'Company is required' },
      },
    });
  });

  it('maps ZodError to 400 VALIDATION_ERROR with field details', () => {
    const { res, status, json } = createMockResponse();
    const parsed = z.object({ email: z.string().email('Invalid email') }).safeParse({ email: 'x' });
    if (parsed.success) {
      throw new Error('Expected ZodError');
    }

    errorHandler(parsed.error, mockReq, res, noopNext);

    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        details: { email: 'Invalid email' },
      },
    });
  });

  it('maps malformed JSON SyntaxError to 400 INVALID_JSON', () => {
    const { res, status, json } = createMockResponse();
    const err = Object.assign(new SyntaxError('Unexpected token'), {
      status: 400,
      type: 'entity.parse.failed',
    });

    errorHandler(err, mockReq, res, noopNext);

    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith({
      error: {
        code: 'INVALID_JSON',
        message: 'Malformed JSON request body',
      },
    });
  });

  it('maps payload too large error to 413 PAYLOAD_TOO_LARGE', () => {
    const { res, status, json } = createMockResponse();
    const err = Object.assign(new Error('request entity too large'), {
      status: 413,
      type: 'entity.too.large',
    });

    errorHandler(err, mockReq, res, noopNext);

    expect(status).toHaveBeenCalledWith(413);
    expect(json).toHaveBeenCalledWith({
      error: {
        code: 'PAYLOAD_TOO_LARGE',
        message: 'Request body exceeds 100kb limit',
      },
    });
  });

  it('maps Mongoose ValidationError to 400 VALIDATION_ERROR', () => {
    const { res, status, json } = createMockResponse();
    const err = new mongoose.Error.ValidationError();
    err.addError(
      'company',
      new mongoose.Error.ValidatorError({
        path: 'company',
        message: 'Company is required',
      }),
    );

    errorHandler(err, mockReq, res, noopNext);

    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        details: { company: 'Company is required' },
      },
    });
  });

  it('maps Mongoose CastError on ObjectId to 400 INVALID_ID', () => {
    const { res, status, json } = createMockResponse();
    const err = new mongoose.Error.CastError('ObjectId', 'bad-id', '_id');

    errorHandler(err, mockReq, res, noopNext);

    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith({
      error: {
        code: 'INVALID_ID',
        message: 'Invalid resource id',
        details: { _id: 'Invalid resource id' },
      },
    });
  });

  it('maps Mongo duplicate key error (11000) to 409 CONFLICT', () => {
    const { res, status, json } = createMockResponse();
    const err = Object.assign(new Error('E11000 duplicate key'), {
      code: 11000,
      keyPattern: { email: 1 },
    });

    errorHandler(err, mockReq, res, noopNext);

    expect(status).toHaveBeenCalledWith(409);
    expect(json).toHaveBeenCalledWith({
      error: {
        code: 'CONFLICT',
        message: 'An account with this email already exists',
        details: { email: 'email already exists' },
      },
    });
  });

  it('maps JWT expired and invalid token errors to 401', () => {
    const expiredMock = createMockResponse();
    const expiredErr = new Error('jwt expired');
    expiredErr.name = 'TokenExpiredError';
    errorHandler(expiredErr, mockReq, expiredMock.res, noopNext);
    expect(expiredMock.status).toHaveBeenCalledWith(401);
    expect(expiredMock.json).toHaveBeenCalledWith({
      error: {
        code: 'TOKEN_EXPIRED',
        message: 'Authentication token has expired',
      },
    });

    const invalidMock = createMockResponse();
    const invalidErr = new Error('invalid signature');
    invalidErr.name = 'JsonWebTokenError';
    errorHandler(invalidErr, mockReq, invalidMock.res, noopNext);
    expect(invalidMock.status).toHaveBeenCalledWith(401);
    expect(invalidMock.json).toHaveBeenCalledWith({
      error: {
        code: 'INVALID_TOKEN',
        message: 'Invalid authentication token',
      },
    });
  });

  it('maps unexpected errors to 500 and hides internal message in production', () => {
    const originalNodeEnv = env.NODE_ENV;
    const devMock = createMockResponse();
    errorHandler(new Error('Database exploded'), mockReq, devMock.res, noopNext);
    expect(devMock.status).toHaveBeenCalledWith(500);
    expect(devMock.json).toHaveBeenCalledWith({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Database exploded',
      },
    });

    const mutableEnv = env as { NODE_ENV: 'development' | 'test' | 'production' };
    mutableEnv.NODE_ENV = 'production';
    try {
      const prodMock = createMockResponse();
      errorHandler(new Error('Sensitive stack info'), mockReq, prodMock.res, noopNext);
      expect(prodMock.status).toHaveBeenCalledWith(500);
      expect(prodMock.json).toHaveBeenCalledWith({
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Internal server error',
        },
      });
    } finally {
      mutableEnv.NODE_ENV = originalNodeEnv;
    }
  });
});
