import type { Request, Response } from 'express';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { validate } from '../src/middleware/validate.js';
import { ApiError } from '../src/utils/ApiError.js';

function createMockReq(overrides: Partial<Request> = {}): Request {
  return {
    body: {},
    query: {},
    params: {},
    ...overrides,
  } as Request;
}

describe('validate middleware', () => {
  it('stores parsed params, query, and body on req.validated without overwriting req.query', () => {
    const rawQuery = { page: '2' };
    const req = createMockReq({
      params: { id: 'abc123' },
      query: rawQuery,
      body: { company: '  Acme Corp  ' },
    });
    const next = vi.fn();

    const middleware = validate({
      params: z.object({ id: z.string().min(1) }),
      query: z.object({ page: z.coerce.number().int().positive() }),
      body: z.object({ company: z.string().trim().min(1) }).strict(),
    });

    middleware(req, {} as Response, next);

    expect(next).toHaveBeenCalledWith();
    expect(req.validated).toEqual({
      params: { id: 'abc123' },
      query: { page: 2 },
      body: { company: 'Acme Corp' },
    });
    expect(req.query).toBe(rawQuery);
    expect(req.query.page).toBe('2');
  });

  it('keeps only the first error message per field and forwards ApiError(400)', () => {
    const req = createMockReq({
      body: { password: '' },
    });
    const next = vi.fn();

    const middleware = validate({
      body: z.object({
        password: z
          .string()
          .min(8, 'Must be at least 8 characters')
          .regex(/\d/, 'Must contain a number'),
      }),
    });

    middleware(req, {} as Response, next);

    expect(next).toHaveBeenCalledTimes(1);
    const err = next.mock.calls[0]?.[0];
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).statusCode).toBe(400);
    expect((err as ApiError).code).toBe('VALIDATION_ERROR');
    expect((err as ApiError).details).toEqual({
      password: 'Must be at least 8 characters',
    });
  });

  it('reports unknown fields from .strict() schemas in error details', () => {
    const req = createMockReq({
      body: { company: 'Acme', user: 'hijack-id' },
    });
    const next = vi.fn();

    const middleware = validate({
      body: z.object({ company: z.string().min(1) }).strict(),
    });

    middleware(req, {} as Response, next);

    const err = next.mock.calls[0]?.[0] as ApiError;
    expect(err).toBeInstanceOf(ApiError);
    expect(err.statusCode).toBe(400);
    expect(err.details).toHaveProperty('user');
  });
});
