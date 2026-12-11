import { randomUUID } from 'node:crypto';
import type { Express } from 'express';
import request from 'supertest';

export interface TestUserCredentials {
  name: string;
  email: string;
  password: string;
}

export interface RegisteredTestUser {
  user: {
    id: string;
    name: string;
    email: string;
    createdAt: string;
    updatedAt: string;
  };
  token: string;
  credentials: TestUserCredentials;
}

export async function registerUser(
  app: Express,
  overrides: Partial<TestUserCredentials> = {},
): Promise<RegisteredTestUser> {
  const credentials: TestUserCredentials = {
    name: overrides.name ?? 'Test User',
    email: overrides.email ?? `user-${randomUUID()}@example.com`,
    password: overrides.password ?? 'Password123',
  };

  const res = await request(app).post('/api/auth/register').send(credentials);
  if (res.status !== 201) {
    throw new Error(`Failed to register test user: ${res.status} ${JSON.stringify(res.body)}`);
  }

  return {
    user: res.body.user,
    token: res.body.token,
    credentials,
  };
}
