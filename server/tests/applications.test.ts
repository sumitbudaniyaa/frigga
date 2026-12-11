import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { registerUser } from './helpers/auth.js';
import { clearDb, startDb, stopDb } from './helpers/db.js';

const app = createApp();

beforeAll(async () => {
  await startDb();
});

afterEach(async () => {
  await clearDb();
});

afterAll(async () => {
  await stopDb();
});

function authHeader(token: string) {
  return { Authorization: `Bearer ${token}` };
}

function addDaysIso(daysFromNow: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + daysFromNow);
  return d.toISOString().slice(0, 10);
}

describe('Applications API (/api/applications)', () => {
  it('requires authentication on list and stats endpoints', async () => {
    const listRes = await request(app).get('/api/applications');
    const statsRes = await request(app).get('/api/applications/stats');

    expect(listRes.status).toBe(401);
    expect(statsRes.status).toBe(401);
  });

  describe('CRUD, validation, and statusHistory hooks', () => {
    it('creates, reads, updates (with history & date rules), and deletes an application', async () => {
      const { user, token } = await registerUser(app);

      // Create with default status (wishlist)
      const createRes = await request(app).post('/api/applications').set(authHeader(token)).send({
        company: '  Linear  ',
        role: 'Senior Frontend Engineer',
        location: 'Remote',
        jobUrl: 'https://linear.app/careers',
        source: 'Company site',
        salary: '$180k',
        notes: 'Great engineering culture',
      });

      expect(createRes.status).toBe(201);
      const created = createRes.body.application;
      expect(created).toMatchObject({
        id: expect.any(String),
        user: user.id,
        company: 'Linear',
        role: 'Senior Frontend Engineer',
        status: 'wishlist',
        location: 'Remote',
        jobUrl: 'https://linear.app/careers',
      });
      expect(created.appliedDate).toBeUndefined();
      expect(created.statusHistory).toHaveLength(1);
      expect(created.statusHistory[0].status).toBe('wishlist');

      // Update non-status field -> statusHistory should NOT grow
      const notesUpdateRes = await request(app)
        .patch(`/api/applications/${created.id}`)
        .set(authHeader(token))
        .send({ notes: 'Followed up with recruiter', location: null });

      expect(notesUpdateRes.status).toBe(200);
      expect(notesUpdateRes.body.application.notes).toBe('Followed up with recruiter');
      expect(notesUpdateRes.body.application.location).toBeUndefined();
      expect(notesUpdateRes.body.application.statusHistory).toHaveLength(1);

      // Transition status to "applied" without appliedDate -> auto-fills appliedDate + appends history
      const appliedUpdateRes = await request(app)
        .patch(`/api/applications/${created.id}`)
        .set(authHeader(token))
        .send({ status: 'applied' });

      expect(appliedUpdateRes.status).toBe(200);
      expect(appliedUpdateRes.body.application.status).toBe('applied');
      expect(appliedUpdateRes.body.application.appliedDate).toEqual(expect.any(String));
      expect(appliedUpdateRes.body.application.statusHistory).toHaveLength(2);
      expect(appliedUpdateRes.body.application.statusHistory[1].status).toBe('applied');

      // Re-sending the same status must not duplicate statusHistory
      const sameStatusRes = await request(app)
        .patch(`/api/applications/${created.id}`)
        .set(authHeader(token))
        .send({ status: 'applied' });
      expect(sameStatusRes.status).toBe(200);
      expect(sameStatusRes.body.application.statusHistory).toHaveLength(2);

      // GET /:id returns full detail including statusHistory
      const getRes = await request(app)
        .get(`/api/applications/${created.id}`)
        .set(authHeader(token));
      expect(getRes.status).toBe(200);
      expect(getRes.body.application.statusHistory).toHaveLength(2);

      // DELETE /:id returns 204 and subsequent GET returns 404
      const deleteRes = await request(app)
        .delete(`/api/applications/${created.id}`)
        .set(authHeader(token));
      expect(deleteRes.status).toBe(204);

      const afterDeleteRes = await request(app)
        .get(`/api/applications/${created.id}`)
        .set(authHeader(token));
      expect(afterDeleteRes.status).toBe(404);
    });

    it('auto-fills appliedDate when creating directly with status "applied"', async () => {
      const { token } = await registerUser(app);

      const res = await request(app).post('/api/applications').set(authHeader(token)).send({
        company: 'Vercel',
        role: 'Product Engineer',
        status: 'applied',
      });

      expect(res.status).toBe(201);
      expect(res.body.application.appliedDate).toEqual(expect.any(String));
      expect(res.body.application.statusHistory).toHaveLength(1);
      expect(res.body.application.statusHistory[0].status).toBe('applied');
    });

    it('rejects invalid jobUrl, unknown fields, and followUpDate before appliedDate on create & update', async () => {
      const { token } = await registerUser(app);

      const badCreateRes = await request(app)
        .post('/api/applications')
        .set(authHeader(token))
        .send({
          company: 'Acme',
          role: 'Engineer',
          jobUrl: 'javascript:alert(1)',
          appliedDate: '2026-12-10',
          followUpDate: '2026-12-09',
          statusHistory: [{ status: 'offer' }],
        });

      expect(badCreateRes.status).toBe(400);
      expect(badCreateRes.body.error.code).toBe('VALIDATION_ERROR');
      expect(badCreateRes.body.error.details).toMatchObject({
        jobUrl: expect.any(String),
        followUpDate: expect.any(String),
        statusHistory: expect.any(String),
      });

      const validRes = await request(app).post('/api/applications').set(authHeader(token)).send({
        company: 'Stripe',
        role: 'Backend Engineer',
        status: 'applied',
        appliedDate: '2026-12-10',
        followUpDate: '2026-12-12',
      });
      const appId = validRes.body.application.id;

      // Partial update setting followUpDate before stored appliedDate -> 400
      const badFollowUpPatch = await request(app)
        .patch(`/api/applications/${appId}`)
        .set(authHeader(token))
        .send({ followUpDate: '2026-12-09' });

      expect(badFollowUpPatch.status).toBe(400);
      expect(badFollowUpPatch.body.error.details.followUpDate).toBe(
        'Follow-up date cannot be before applied date',
      );

      // Partial update moving appliedDate after stored followUpDate -> 400
      const badAppliedPatch = await request(app)
        .patch(`/api/applications/${appId}`)
        .set(authHeader(token))
        .send({ appliedDate: '2026-12-15' });

      expect(badAppliedPatch.status).toBe(400);
      expect(badAppliedPatch.body.error.details.followUpDate).toBe(
        'Follow-up date cannot be before applied date',
      );

      // Empty PATCH body -> 400
      const emptyPatch = await request(app)
        .patch(`/api/applications/${appId}`)
        .set(authHeader(token))
        .send({});
      expect(emptyPatch.status).toBe(400);
    });

    it('returns 400 for malformed ObjectId and 404 for missing id', async () => {
      const { token } = await registerUser(app);
      const missingId = new mongoose.Types.ObjectId().toString();

      const badIdRes = await request(app).get('/api/applications/not-an-id').set(authHeader(token));
      expect(badIdRes.status).toBe(400);
      expect(badIdRes.body.error.code).toBe('VALIDATION_ERROR');

      const missingRes = await request(app)
        .get(`/api/applications/${missingId}`)
        .set(authHeader(token));
      expect(missingRes.status).toBe(404);
      expect(missingRes.body.error.code).toBe('NOT_FOUND');
    });
  });

  describe('User isolation', () => {
    it('prevents user B from reading, updating, deleting, listing, or counting user A applications', async () => {
      const userA = await registerUser(app, { email: 'alice@example.com' });
      const userB = await registerUser(app, { email: 'bob@example.com' });

      const createRes = await request(app)
        .post('/api/applications')
        .set(authHeader(userA.token))
        .send({
          company: 'Secret Co',
          role: 'Staff Engineer',
          status: 'interviewing',
          appliedDate: addDaysIso(-5),
          followUpDate: addDaysIso(-1),
        });
      const appId = createRes.body.application.id;

      const getRes = await request(app)
        .get(`/api/applications/${appId}`)
        .set(authHeader(userB.token));
      const patchRes = await request(app)
        .patch(`/api/applications/${appId}`)
        .set(authHeader(userB.token))
        .send({ notes: 'tampered' });
      const deleteRes = await request(app)
        .delete(`/api/applications/${appId}`)
        .set(authHeader(userB.token));
      const listRes = await request(app).get('/api/applications').set(authHeader(userB.token));
      const statsRes = await request(app)
        .get('/api/applications/stats')
        .set(authHeader(userB.token));

      expect(getRes.status).toBe(404);
      expect(patchRes.status).toBe(404);
      expect(deleteRes.status).toBe(404);
      expect(listRes.status).toBe(200);
      expect(listRes.body.items).toEqual([]);
      expect(listRes.body.pagination.total).toBe(0);
      expect(statsRes.status).toBe(200);
      expect(statsRes.body.stats.total).toBe(0);
      expect(statsRes.body.stats.overdueFollowUps).toBe(0);
      expect(statsRes.body.stats.weeklyApplications).toHaveLength(8);
    });
  });

  describe('List search, filters, sorting, and pagination', () => {
    it('supports literal regex search, status & followUp filters, sorting, and pagination', async () => {
      const { token } = await registerUser(app);

      const seeds = [
        {
          company: 'C++ Systems',
          role: 'Compiler Engineer',
          location: 'Berlin',
          status: 'applied',
          appliedDate: addDaysIso(-10),
          followUpDate: addDaysIso(-2), // overdue
        },
        {
          company: 'Acme Corp',
          role: 'Frontend Lead',
          location: 'New York',
          status: 'interviewing',
          appliedDate: addDaysIso(-5),
          followUpDate: addDaysIso(2), // upcoming
        },
        {
          company: 'Beta Labs',
          role: 'Platform Engineer',
          location: 'Remote',
          status: 'rejected',
          appliedDate: addDaysIso(-12),
          followUpDate: addDaysIso(-3), // inactive status, should NOT count as overdue
        },
        {
          company: 'Delta AI',
          role: 'ML Engineer',
          location: 'London',
          status: 'wishlist',
          followUpDate: addDaysIso(1), // inactive status, should NOT count as upcoming
        },
      ];

      for (const body of seeds) {
        await request(app).post('/api/applications').set(authHeader(token)).send(body);
      }

      // List omits statusHistory
      const allRes = await request(app)
        .get('/api/applications?sort=company&page=1&limit=2')
        .set(authHeader(token));
      expect(allRes.status).toBe(200);
      expect(allRes.body.pagination).toEqual({
        page: 1,
        limit: 2,
        total: 4,
        totalPages: 2,
      });
      expect(allRes.body.items.map((item: { company: string }) => item.company)).toEqual([
        'Acme Corp',
        'Beta Labs',
      ]);
      expect(allRes.body.items[0]).not.toHaveProperty('statusHistory');

      // Page 2
      const page2Res = await request(app)
        .get('/api/applications?sort=company&page=2&limit=2')
        .set(authHeader(token));
      expect(page2Res.body.items.map((item: { company: string }) => item.company)).toEqual([
        'C++ Systems',
        'Delta AI',
      ]);

      // Search with regex metacharacters treated literally & case-insensitively
      const searchRes = await request(app)
        .get('/api/applications?q=' + encodeURIComponent('c++'))
        .set(authHeader(token));
      expect(searchRes.status).toBe(200);
      expect(searchRes.body.items).toHaveLength(1);
      expect(searchRes.body.items[0].company).toBe('C++ Systems');

      // Search matching location
      const locationSearch = await request(app)
        .get('/api/applications?q=london')
        .set(authHeader(token));
      expect(locationSearch.body.items).toHaveLength(1);
      expect(locationSearch.body.items[0].company).toBe('Delta AI');

      // Overdue filter excludes rejected
      const overdueRes = await request(app)
        .get('/api/applications?followUp=overdue')
        .set(authHeader(token));
      expect(overdueRes.body.items).toHaveLength(1);
      expect(overdueRes.body.items[0].company).toBe('C++ Systems');

      // Upcoming filter excludes wishlist
      const upcomingRes = await request(app)
        .get('/api/applications?followUp=upcoming')
        .set(authHeader(token));
      expect(upcomingRes.body.items).toHaveLength(1);
      expect(upcomingRes.body.items[0].company).toBe('Acme Corp');

      // Status filter
      const statusRes = await request(app)
        .get('/api/applications?status=rejected')
        .set(authHeader(token));
      expect(statusRes.body.items).toHaveLength(1);
      expect(statusRes.body.items[0].company).toBe('Beta Labs');
    });
  });

  describe('GET /api/applications/stats', () => {
    it('computes status counts, response rate, overdue, next 5 upcoming, and 8-week trend', async () => {
      const { token } = await registerUser(app);

      const dataset = [
        { company: 'W1', role: 'Dev', status: 'wishlist' },
        {
          company: 'A1',
          role: 'Dev',
          status: 'applied',
          appliedDate: addDaysIso(-2),
          followUpDate: addDaysIso(-1), // overdue
        },
        {
          company: 'A2',
          role: 'Dev',
          status: 'applied',
          appliedDate: addDaysIso(-1),
          followUpDate: addDaysIso(1), // upcoming #1
        },
        {
          company: 'I1',
          role: 'Dev',
          status: 'interviewing',
          appliedDate: addDaysIso(-14),
          followUpDate: addDaysIso(3), // upcoming #3
        },
        {
          company: 'I2',
          role: 'Dev',
          status: 'interviewing',
          appliedDate: addDaysIso(-15),
          followUpDate: addDaysIso(2), // upcoming #2
        },
        {
          company: 'I3',
          role: 'Dev',
          status: 'interviewing',
          appliedDate: addDaysIso(-21),
          followUpDate: addDaysIso(5), // upcoming #5
        },
        {
          company: 'I4',
          role: 'Dev',
          status: 'interviewing',
          appliedDate: addDaysIso(-21),
          followUpDate: addDaysIso(4), // upcoming #4
        },
        {
          company: 'I5',
          role: 'Dev',
          status: 'interviewing',
          appliedDate: addDaysIso(-21),
          followUpDate: addDaysIso(10), // 6th upcoming -> truncated
        },
        {
          company: 'O1',
          role: 'Dev',
          status: 'offer',
          appliedDate: addDaysIso(-28),
        },
        {
          company: 'R1',
          role: 'Dev',
          status: 'rejected',
          appliedDate: addDaysIso(-28),
        },
        {
          company: 'WD1',
          role: 'Dev',
          status: 'withdrawn',
          appliedDate: addDaysIso(-28),
        },
      ];

      for (const body of dataset) {
        await request(app).post('/api/applications').set(authHeader(token)).send(body);
      }

      const res = await request(app).get('/api/applications/stats').set(authHeader(token));

      expect(res.status).toBe(200);
      const { stats } = res.body;
      expect(stats.total).toBe(11);
      expect(stats.byStatus).toEqual({
        wishlist: 1,
        applied: 2,
        interviewing: 5,
        offer: 1,
        rejected: 1,
        withdrawn: 1,
      });
      // Responded = 5 interviewing + 1 offer + 1 rejected = 7; Non-wishlist = 10 -> 70%
      expect(stats.responseRate).toBe(70);
      expect(stats.overdueFollowUps).toBe(1);
      expect(stats.upcomingFollowUps).toHaveLength(5);
      expect(stats.upcomingFollowUps.map((u: { company: string }) => u.company)).toEqual([
        'A2',
        'I2',
        'I1',
        'I4',
        'I3',
      ]);

      expect(stats.weeklyApplications).toHaveLength(8);
      const weeklySum = stats.weeklyApplications.reduce(
        (sum: number, item: { count: number }) => sum + item.count,
        0,
      );
      expect(weeklySum).toBe(11);
    });
  });
});
