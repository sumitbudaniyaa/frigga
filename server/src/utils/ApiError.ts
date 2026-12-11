export class ApiError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: Record<string, string>;
  public readonly isOperational = true;

  constructor(statusCode: number, code: string, message: string, details?: Record<string, string>) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Object.setPrototypeOf(this, new.target.prototype);
  }

  static badRequest(
    message = 'Validation failed',
    details?: Record<string, string>,
    code = 'VALIDATION_ERROR',
  ): ApiError {
    return new ApiError(400, code, message, details);
  }

  static unauthorized(message = 'Unauthorized', code = 'UNAUTHORIZED'): ApiError {
    return new ApiError(401, code, message);
  }

  static notFound(message = 'Resource not found', code = 'NOT_FOUND'): ApiError {
    return new ApiError(404, code, message);
  }

  static conflict(
    message = 'Resource already exists',
    code = 'CONFLICT',
    details?: Record<string, string>,
  ): ApiError {
    return new ApiError(409, code, message, details);
  }

  static tooManyRequests(
    message = 'Too many requests, please try again later',
    code = 'RATE_LIMIT_EXCEEDED',
  ): ApiError {
    return new ApiError(429, code, message);
  }
}
