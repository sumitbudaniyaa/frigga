import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    clearMocks: true,
    restoreMocks: true,
    hookTimeout: 60_000,
    testTimeout: 30_000,
    env: {
      NODE_ENV: 'test',
      PORT: '5000',
      MONGODB_URI: 'mongodb://127.0.0.1:27017/applytrack_test',
      JWT_SECRET: 'test-jwt-secret-that-is-at-least-32-chars',
      JWT_EXPIRES_IN: '7d',
      CLIENT_ORIGIN: 'http://localhost:5173',
    },
  },
});
