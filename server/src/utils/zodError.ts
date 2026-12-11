import { z } from 'zod';

/**
 * Collapses Zod validation issues into `{ field: firstMessage }`.
 */
export function formatZodIssues(error: z.ZodError): Record<string, string> {
  const details: Record<string, string> = {};

  for (const issue of error.issues) {
    let field = '_root';
    if (issue.path.length > 0) {
      field = issue.path.map(String).join('.');
    } else if (issue.code === 'unrecognized_keys' && issue.keys[0]) {
      field = issue.keys[0];
    }

    if (!(field in details)) {
      details[field] = issue.message;
    }
  }

  return details;
}
