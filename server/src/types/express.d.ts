export interface ValidatedRequestData {
  body?: unknown;
  query?: unknown;
  params?: unknown;
}

declare module 'express-serve-static-core' {
  interface Request {
    userId?: string;
    validated?: ValidatedRequestData;
  }
}
