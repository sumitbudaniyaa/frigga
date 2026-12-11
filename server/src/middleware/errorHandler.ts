import type { ErrorRequestHandler, RequestHandler } from 'express';
import mongoose from 'mongoose';
import { ZodError } from 'zod';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { logger } from '../utils/logger.js';
import { formatZodIssues } from '../utils/zodError.js';

interface ErrorEnvelope {
  error: {
    code: string;
    message: string;
    details?: Record<string, string>;
  };
}

interface HttpLikeError {
  status?: number;
  statusCode?: number;
  type?: string;
  code?: number | string;
  keyPattern?: Record<string, unknown>;
  keyValue?: Record<string, unknown>;
}

function sendError(
  res: Parameters<ErrorRequestHandler>[2],
  statusCode: number,
  code: string,
  message: string,
  details?: Record<string, string>,
): void {
  const payload: ErrorEnvelope = {
    error: {
      code,
      message,
      ...(details && Object.keys(details).length > 0 ? { details } : {}),
    },
  };
  res.status(statusCode).json(payload);
}

function formatMongooseValidation(err: mongoose.Error.ValidationError): Record<string, string> {
  const details: Record<string, string> = {};
  for (const [field, validationErr] of Object.entries(err.errors)) {
    if (!(field in details)) {
      details[field] = validationErr.message;
    }
  }
  return details;
}

function isBodyParseError(err: unknown): boolean {
  if (!(err instanceof SyntaxError)) {
    return false;
  }
  const httpErr = err as HttpLikeError;
  return httpErr.type === 'entity.parse.failed' || httpErr.status === 400;
}

function isPayloadTooLargeError(err: unknown): boolean {
  if (typeof err !== 'object' || err === null) {
    return false;
  }
  const httpErr = err as HttpLikeError;
  return httpErr.type === 'entity.too.large' || httpErr.status === 413;
}

function isDuplicateKeyError(err: unknown): err is HttpLikeError {
  if (typeof err !== 'object' || err === null) {
    return false;
  }
  return (err as HttpLikeError).code === 11000;
}

export const notFound: RequestHandler = (req, _res, next) => {
  next(ApiError.notFound(`Route ${req.method} ${req.originalUrl} not found`, 'ROUTE_NOT_FOUND'));
};

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  if (err instanceof ApiError) {
    sendError(res, err.statusCode, err.code, err.message, err.details);
    return;
  }

  if (err instanceof ZodError) {
    sendError(res, 400, 'VALIDATION_ERROR', 'Validation failed', formatZodIssues(err));
    return;
  }

  if (isBodyParseError(err)) {
    sendError(res, 400, 'INVALID_JSON', 'Malformed JSON request body');
    return;
  }

  if (isPayloadTooLargeError(err)) {
    sendError(res, 413, 'PAYLOAD_TOO_LARGE', 'Request body exceeds 100kb limit');
    return;
  }

  if (err instanceof mongoose.Error.ValidationError) {
    sendError(res, 400, 'VALIDATION_ERROR', 'Validation failed', formatMongooseValidation(err));
    return;
  }

  if (err instanceof mongoose.Error.CastError) {
    const isObjectId = err.kind === 'ObjectId' || err.path === '_id';
    const field = err.path || 'id';
    const message = isObjectId ? 'Invalid resource id' : `Invalid ${field}`;
    sendError(res, 400, isObjectId ? 'INVALID_ID' : 'BAD_REQUEST', message, {
      [field]: message,
    });
    return;
  }

  if (isDuplicateKeyError(err)) {
    const duplicateFields = Object.keys(err.keyPattern ?? err.keyValue ?? {});
    const primaryField = duplicateFields[0];
    const details = primaryField ? { [primaryField]: `${primaryField} already exists` } : undefined;
    const message =
      primaryField === 'email'
        ? 'An account with this email already exists'
        : 'Resource already exists';
    sendError(res, 409, 'CONFLICT', message, details);
    return;
  }

  if (err instanceof Error && err.name === 'TokenExpiredError') {
    sendError(res, 401, 'TOKEN_EXPIRED', 'Authentication token has expired');
    return;
  }

  if (err instanceof Error && (err.name === 'JsonWebTokenError' || err.name === 'NotBeforeError')) {
    sendError(res, 401, 'INVALID_TOKEN', 'Invalid authentication token');
    return;
  }

  logger.error({ err, method: req.method, path: req.originalUrl }, 'Unhandled server error');
  const message =
    env.NODE_ENV === 'production'
      ? 'Internal server error'
      : err instanceof Error
        ? err.message
        : 'Internal server error';
  sendError(res, 500, 'INTERNAL_ERROR', message);
};
