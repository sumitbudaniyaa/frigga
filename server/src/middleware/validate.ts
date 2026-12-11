import type { RequestHandler } from 'express';
import type { z } from 'zod';
import { ApiError } from '../utils/ApiError.js';
import { formatZodIssues } from '../utils/zodError.js';

export interface ValidationSchemas<
  TBody extends z.ZodType = z.ZodType,
  TQuery extends z.ZodType = z.ZodType,
  TParams extends z.ZodType = z.ZodType,
> {
  body?: TBody;
  query?: TQuery;
  params?: TParams;
}

/**
 * Validates request body/query/params with Zod and stores parsed outputs on `req.validated`.
 * Express 5 exposes `req.query` as a read-only getter, so parsed query params must not overwrite `req.query`.
 */
export function validate(schemas: ValidationSchemas): RequestHandler {
  return (req, _res, next) => {
    const details: Record<string, string> = {};
    const parsed: { body?: unknown; query?: unknown; params?: unknown } = {};

    const targets: Array<keyof ValidationSchemas> = ['params', 'query', 'body'];
    for (const target of targets) {
      const schema = schemas[target];
      if (!schema) {
        continue;
      }

      const result = schema.safeParse(req[target]);
      if (!result.success) {
        const targetDetails = formatZodIssues(result.error);
        for (const [field, message] of Object.entries(targetDetails)) {
          if (!(field in details)) {
            details[field] = message;
          }
        }
      } else {
        parsed[target] = result.data;
      }
    }

    if (Object.keys(details).length > 0) {
      next(ApiError.badRequest('Validation failed', details));
      return;
    }

    req.validated = {
      ...req.validated,
      ...parsed,
    };
    next();
  };
}
