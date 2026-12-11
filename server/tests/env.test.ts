import { describe, expect, it } from 'vitest';
import { parseEnv } from '../src/config/env.js';

const validBaseEnv: NodeJS.ProcessEnv = {
  MONGODB_URI: 'mongodb://127.0.0.1:27017/applytrack',
  JWT_SECRET: 'a-very-secure-secret-that-is-over-32-chars',
};

describe('parseEnv', () => {
  it('applies defaults for optional variables and coerces PORT', () => {
    const parsed = parseEnv({
      ...validBaseEnv,
      PORT: '8080',
    });

    expect(parsed).toEqual({
      NODE_ENV: 'development',
      PORT: 8080,
      MONGODB_URI: 'mongodb://127.0.0.1:27017/applytrack',
      JWT_SECRET: 'a-very-secure-secret-that-is-over-32-chars',
      JWT_EXPIRES_IN: '7d',
      CLIENT_ORIGIN: 'http://localhost:5173',
    });
  });

  it('throws when MONGODB_URI is missing or blank', () => {
    expect(() =>
      parseEnv({
        JWT_SECRET: validBaseEnv.JWT_SECRET,
        MONGODB_URI: '   ',
      }),
    ).toThrow(/MONGODB_URI/);
  });

  it('throws when JWT_SECRET is shorter than 32 characters', () => {
    expect(() =>
      parseEnv({
        MONGODB_URI: validBaseEnv.MONGODB_URI,
        JWT_SECRET: 'too-short',
      }),
    ).toThrow(/JWT_SECRET/);
  });

  it('throws when CLIENT_ORIGIN is not a valid URL or PORT is out of range', () => {
    expect(() =>
      parseEnv({
        ...validBaseEnv,
        CLIENT_ORIGIN: 'not-a-url',
        PORT: '70000',
      }),
    ).toThrow(/PORT[\s\S]*CLIENT_ORIGIN/);
  });
});
