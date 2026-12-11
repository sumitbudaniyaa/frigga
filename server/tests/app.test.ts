import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import * as db from '../src/config/db.js';

describe('app foundation routes and error handling', () => {
  it('returns 503 on GET /api/health when database is disconnected', async () => {
    vi.spyOn(db, 'isDatabaseConnected').mockReturnValue(false);
    const app = createApp();

    const res = await request(app).get('/api/health');

    expect(res.status).toBe(503);
    expect(res.body).toEqual({ status: 'error', db: false });
  });

  it('returns 200 on GET /api/health when database is connected', async () => {
    vi.spyOn(db, 'isDatabaseConnected').mockReturnValue(true);
    const app = createApp();

    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', db: true });
  });

  it('returns 404 JSON in standard error shape for unknown routes', async () => {
    const app = createApp();

    const res = await request(app).get('/api/does-not-exist');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      error: {
        code: 'ROUTE_NOT_FOUND',
        message: 'Route GET /api/does-not-exist not found',
      },
    });
  });

  it('returns 400 INVALID_JSON when request body contains malformed JSON', async () => {
    const app = createApp();

    const res = await request(app)
      .post('/api/health')
      .set('Content-Type', 'application/json')
      .send('{"broken":');

    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      error: {
        code: 'INVALID_JSON',
        message: 'Malformed JSON request body',
      },
    });
  });

  it('returns 413 PAYLOAD_TOO_LARGE when request body exceeds 100kb', async () => {
    const app = createApp();
    const oversizedPayload = JSON.stringify({ data: 'x'.repeat(110 * 1024) });

    const res = await request(app)
      .post('/api/health')
      .set('Content-Type', 'application/json')
      .send(oversizedPayload);

    expect(res.status).toBe(413);
    expect(res.body).toEqual({
      error: {
        code: 'PAYLOAD_TOO_LARGE',
        message: 'Request body exceeds 100kb limit',
      },
    });
  });
});
