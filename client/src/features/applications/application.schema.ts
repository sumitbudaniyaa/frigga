import { z } from 'zod';
import { STATUSES } from '../../lib/constants';

export function isHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export const applicationFormSchema = z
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
    location: z.string().trim().max(150, 'Location must be at most 150 characters'),
    jobUrl: z
      .string()
      .trim()
      .max(2000, 'Job URL must be at most 2000 characters')
      .refine((val) => val === '' || isHttpUrl(val), 'Job URL must be a valid http or https URL'),
    source: z.string().trim().max(100, 'Source must be at most 100 characters'),
    salary: z.string().trim().max(100, 'Salary must be at most 100 characters'),
    status: z.enum(STATUSES),
    appliedDate: z.string(),
    followUpDate: z.string(),
    notes: z.string().trim().max(2000, 'Notes must be at most 2000 characters'),
  })
  .superRefine((data, ctx) => {
    if (data.appliedDate && data.followUpDate && data.followUpDate < data.appliedDate) {
      ctx.addIssue({
        code: 'custom',
        path: ['followUpDate'],
        message: 'Follow-up date cannot be before applied date',
      });
    }
  });

export type ApplicationFormValues = z.infer<typeof applicationFormSchema>;
