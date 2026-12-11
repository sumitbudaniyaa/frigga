import { z } from 'zod';
import { FOLLOW_UP_FILTERS, SORT_OPTIONS, STATUSES } from '../constants.js';

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

export function isHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function startOfUtcDay(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

export function isDateBeforeDay(candidate: Date, reference: Date): boolean {
  return startOfUtcDay(candidate).getTime() < startOfUtcDay(reference).getTime();
}

const emptyIfBlank = (val: unknown): unknown =>
  typeof val === 'string' && val.trim() === '' ? undefined : val;

const nullIfBlank = (val: unknown): unknown =>
  typeof val === 'string' && val.trim() === '' ? null : val;

const optionalTrimmedText = (maxLength: number, label: string) =>
  z.preprocess(
    (val) => (val === null ? undefined : emptyIfBlank(val)),
    z.string().trim().max(maxLength, `${label} must be at most ${maxLength} characters`).optional(),
  );

const nullableTrimmedText = (maxLength: number, label: string) =>
  z.preprocess(
    nullIfBlank,
    z
      .string()
      .trim()
      .max(maxLength, `${label} must be at most ${maxLength} characters`)
      .nullable()
      .optional(),
  );

const httpUrlSchema = z
  .string()
  .trim()
  .max(2000, 'Job URL must be at most 2000 characters')
  .refine(isHttpUrl, 'Job URL must be a valid http or https URL');

const optionalJobUrl = z.preprocess(
  (val) => (val === null ? undefined : emptyIfBlank(val)),
  httpUrlSchema.optional(),
);

const nullableJobUrl = z.preprocess(nullIfBlank, httpUrlSchema.nullable().optional());

const parsedDateSchema = z.preprocess(
  (val) => {
    if (val === null || val === undefined) {
      return val;
    }
    if (typeof val === 'string' && val.trim() === '') {
      return undefined;
    }
    if (val instanceof Date) {
      return val;
    }
    if (typeof val === 'string' || typeof val === 'number') {
      return new Date(val);
    }
    return val;
  },
  z.date({ error: 'Please provide a valid date' }),
);

const optionalDate = z.preprocess(
  (val) => (val === null ? undefined : emptyIfBlank(val)),
  parsedDateSchema.optional(),
);

const nullableDate = z.preprocess(nullIfBlank, parsedDateSchema.nullable().optional());

const emptyStringToUndefined = (val: unknown) => (val === '' ? undefined : val);

export const applicationIdParamSchema = z
  .object({
    id: z.string().regex(OBJECT_ID_REGEX, 'Invalid application id'),
  })
  .strict();

export const createApplicationBodySchema = z
  .object({
    company: z
      .string()
      .trim()
      .min(1, 'Company is required')
      .max(150, 'Company must be at most 150 characters'),
    role: z
      .string()
      .trim()
      .min(1, 'Role is required')
      .max(150, 'Role must be at most 150 characters'),
    location: optionalTrimmedText(150, 'Location'),
    jobUrl: optionalJobUrl,
    source: optionalTrimmedText(100, 'Source'),
    salary: optionalTrimmedText(100, 'Salary'),
    status: z.enum(STATUSES).default('wishlist'),
    appliedDate: optionalDate,
    followUpDate: optionalDate,
    notes: optionalTrimmedText(2000, 'Notes'),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (
      data.appliedDate &&
      data.followUpDate &&
      isDateBeforeDay(data.followUpDate, data.appliedDate)
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['followUpDate'],
        message: 'Follow-up date cannot be before applied date',
      });
    }
  });

export const updateApplicationBodySchema = z
  .object({
    company: z
      .string()
      .trim()
      .min(1, 'Company is required')
      .max(150, 'Company must be at most 150 characters')
      .optional(),
    role: z
      .string()
      .trim()
      .min(1, 'Role is required')
      .max(150, 'Role must be at most 150 characters')
      .optional(),
    location: nullableTrimmedText(150, 'Location'),
    jobUrl: nullableJobUrl,
    source: nullableTrimmedText(100, 'Source'),
    salary: nullableTrimmedText(100, 'Salary'),
    status: z.enum(STATUSES).optional(),
    appliedDate: nullableDate,
    followUpDate: nullableDate,
    notes: nullableTrimmedText(2000, 'Notes'),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const listApplicationsQuerySchema = z
  .object({
    status: z.preprocess(emptyStringToUndefined, z.enum(STATUSES).optional()),
    q: z.preprocess(
      emptyStringToUndefined,
      z.string().trim().max(100, 'Search query must be at most 100 characters').optional(),
    ),
    followUp: z.preprocess(emptyStringToUndefined, z.enum(FOLLOW_UP_FILTERS).optional()),
    sort: z.preprocess(emptyStringToUndefined, z.enum(SORT_OPTIONS).default('-updatedAt')),
    page: z.coerce.number().int().min(1, 'Page must be at least 1').default(1),
    limit: z.coerce
      .number()
      .int()
      .min(1, 'Limit must be at least 1')
      .max(100, 'Limit must be at most 100')
      .default(20),
  })
  .strict();

export type CreateApplicationInput = z.infer<typeof createApplicationBodySchema>;
export type UpdateApplicationInput = z.infer<typeof updateApplicationBodySchema>;
export type ListApplicationsQuery = z.infer<typeof listApplicationsQuerySchema>;
