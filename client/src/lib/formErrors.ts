import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { getErrorMessage, getFieldErrors } from '../api/client';

/**
 * Maps API `error.details` onto matching React Hook Form fields and returns a fallback banner message.
 */
export function applyServerErrors<T extends FieldValues>(
  error: unknown,
  allowedFields: ReadonlySet<Path<T>>,
  setError: UseFormSetError<T>,
  fallbackMessage: string,
): string | null {
  const fieldErrors = getFieldErrors(error);
  let mappedAnyField = false;

  for (const [field, message] of Object.entries(fieldErrors)) {
    if (allowedFields.has(field as Path<T>)) {
      setError(field as Path<T>, { type: 'server', message });
      mappedAnyField = true;
    }
  }

  return mappedAnyField ? null : getErrorMessage(error, fallbackMessage);
}
