import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5001),
  MONGODB_URI: z.string().trim().min(1, 'MONGODB_URI is required'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  JWT_EXPIRES_IN: z.string().trim().min(1, 'JWT_EXPIRES_IN is required').default('7d'),
  CLIENT_ORIGIN: z
    .string()
    .trim()
    .url('CLIENT_ORIGIN must be a valid URL')
    .default('http://localhost:5173'),
});

export type Env = z.infer<typeof envSchema>;

/**
 * Validates raw environment variables and throws a readable error if invalid.
 */
export function parseEnv(rawEnv: NodeJS.ProcessEnv): Env {
  const result = envSchema.safeParse(rawEnv);
  if (!result.success) {
    const formatted = result.error.issues
      .map((issue) => `  - ${issue.path.join('.') || 'ENV'}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid environment configuration:\n${formatted}`);
  }
  return result.data;
}

function loadEnv(): Env {
  if (process.env.NODE_ENV !== 'test') {
    dotenv.config({ quiet: true });
    const serverEnvPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../.env');
    dotenv.config({ path: serverEnvPath, quiet: true });
  }

  try {
    return parseEnv(process.env);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Invalid environment configuration';
    console.error(message);
    process.exit(1);
  }
}

export const env: Env = loadEnv();
