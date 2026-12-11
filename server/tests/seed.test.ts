import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { Application } from '../src/models/Application.js';
import { User } from '../src/models/User.js';
import { DEMO_USER, seedDemoData } from '../src/seed.js';
import { clearDb, startDb, stopDb } from './helpers/db.js';

beforeAll(async () => {
  await startDb();
});

afterEach(async () => {
  await clearDb();
});

afterAll(async () => {
  await stopDb();
});

describe('seedDemoData', () => {
  it('creates demo user and 15 applications across all statuses idempotently', async () => {
    const first = await seedDemoData();
    expect(first).toEqual({ email: DEMO_USER.email, count: 15 });

    const second = await seedDemoData();
    expect(second).toEqual({ email: DEMO_USER.email, count: 15 });

    const users = await User.find({ email: DEMO_USER.email });
    expect(users).toHaveLength(1);

    const apps = await Application.find({ user: users[0]!._id });
    expect(apps).toHaveLength(15);

    const statuses = new Set(apps.map((a) => a.status));
    expect(statuses).toEqual(
      new Set(['wishlist', 'applied', 'interviewing', 'offer', 'rejected', 'withdrawn']),
    );
  });
});
