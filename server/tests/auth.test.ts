import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { signToken } from '../src/middleware/auth.js';
import { User } from '../src/models/User.js';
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

describe('Auth API (/api/auth)', () => {
  describe('POST /api/auth/register', () => {
    it('registers a user, hashes password in DB, and omits password from response', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: '  Alice Johnson  ',
        email: '  Alice@Example.com ',
        password: 'Password123',
      });

      expect(res.status).toBe(201);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user).toMatchObject({
        id: expect.any(String),
        name: 'Alice Johnson',
        email: 'alice@example.com',
      });
      expect(res.body.user).not.toHaveProperty('password');
      expect(res.body.user).not.toHaveProperty('_id');
      expect(res.body.user).not.toHaveProperty('__v');

      const stored = await User.findOne({ email: 'alice@example.com' }).select('+password');
      expect(stored).not.toBeNull();
      expect(stored!.password).not.toBe('Password123');
      expect(stored!.password).toMatch(/^\$2[aby]\$/);
      expect(stored!.toJSON()).toMatchObject({
        id: res.body.user.id,
        name: 'Alice Johnson',
        email: 'alice@example.com',
      });
      expect(stored!.toJSON()).not.toHaveProperty('password');
      expect(stored!.toJSON()).not.toHaveProperty('_id');
      expect(stored!.toJSON()).not.toHaveProperty('__v');

      // Saving a non-password field must not re-hash the existing password hash.
      const originalHash = stored!.password;
      stored!.name = 'Alice Updated';
      await stored!.save();
      const reloaded = await User.findById(stored!._id).select('+password');
      expect(reloaded!.password).toBe(originalHash);
    });

    it('returns 409 CONFLICT for duplicate email (case-insensitive)', async () => {
      await registerUser(app, { email: 'alice@example.com' });

      const res = await request(app).post('/api/auth/register').send({
        name: 'Another Alice',
        email: 'ALICE@Example.com',
        password: 'Password123',
      });

      expect(res.status).toBe(409);
      expect(res.body).toEqual({
        error: {
          code: 'CONFLICT',
          message: 'An account with this email already exists',
          details: {
            email: 'An account with this email already exists',
          },
        },
      });
    });

    it('returns 400 VALIDATION_ERROR with field details on invalid input or unknown fields', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: '   ',
        email: 'not-an-email',
        password: 'short',
        role: 'admin',
      });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expect(res.body.error.message).toBe('Validation failed');
      expect(res.body.error.details).toMatchObject({
        name: expect.any(String),
        email: expect.any(String),
        password: expect.any(String),
        role: expect.any(String),
      });
    });

    it('rejects password missing a number or letter', async () => {
      const noDigit = await request(app).post('/api/auth/register').send({
        name: 'Bob',
        email: 'bob1@example.com',
        password: 'OnlyLettersPassword',
      });
      expect(noDigit.status).toBe(400);
      expect(noDigit.body.error.details.password).toBe('Password must contain at least one number');

      const noLetter = await request(app).post('/api/auth/register').send({
        name: 'Bob',
        email: 'bob2@example.com',
        password: '1234567890',
      });
      expect(noLetter.status).toBe(400);
      expect(noLetter.body.error.details.password).toBe(
        'Password must contain at least one letter',
      );
    });
  });

  describe('POST /api/auth/login', () => {
    it('logs in an existing user (case-insensitive email) and returns user + token', async () => {
      const { user, credentials } = await registerUser(app, {
        email: 'login@example.com',
        password: 'Password123',
      });

      const res = await request(app).post('/api/auth/login').send({
        email: '  LOGIN@EXAMPLE.COM ',
        password: credentials.password,
      });

      expect(res.status).toBe(200);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user).toMatchObject({
        id: user.id,
        email: 'login@example.com',
      });
      expect(res.body.user).not.toHaveProperty('password');
    });

    it('returns the identical 401 response body for wrong password and unknown email', async () => {
      await registerUser(app, {
        email: 'real@example.com',
        password: 'Password123',
      });

      const wrongPasswordRes = await request(app).post('/api/auth/login').send({
        email: 'real@example.com',
        password: 'WrongPassword1',
      });

      const unknownEmailRes = await request(app).post('/api/auth/login').send({
        email: 'missing@example.com',
        password: 'Password123',
      });

      expect(wrongPasswordRes.status).toBe(401);
      expect(unknownEmailRes.status).toBe(401);
      expect(wrongPasswordRes.body).toEqual(unknownEmailRes.body);
      expect(wrongPasswordRes.body).toEqual({
        error: {
          code: 'INVALID_CREDENTIALS',
          message: 'Invalid email or password',
        },
      });
    });
  });

  describe('GET /api/auth/me', () => {
    it('returns the current user with a valid token', async () => {
      const { user, token } = await registerUser(app);

      const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body).toEqual({ user });
      expect(res.body.user).not.toHaveProperty('password');
    });

    it('returns 401 UNAUTHORIZED when token is missing', async () => {
      const res = await request(app).get('/api/auth/me');

      expect(res.status).toBe(401);
      expect(res.body).toEqual({
        error: {
          code: 'UNAUTHORIZED',
          message: 'Authentication required',
        },
      });
    });

    it('returns 401 INVALID_TOKEN when token is forged or malformed', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer forged.jwt.token');

      expect(res.status).toBe(401);
      expect(res.body).toEqual({
        error: {
          code: 'INVALID_TOKEN',
          message: 'Invalid authentication token',
        },
      });
    });

    it('returns 401 TOKEN_EXPIRED with distinct message when token is expired', async () => {
      const { user } = await registerUser(app);
      const expiredToken = signToken(user.id, '-10s');

      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${expiredToken}`);

      expect(res.status).toBe(401);
      expect(res.body).toEqual({
        error: {
          code: 'TOKEN_EXPIRED',
          message: 'Authentication token has expired',
        },
      });
    });

    it('returns 401 UNAUTHORIZED if the user was deleted after token issuance', async () => {
      const { user, token } = await registerUser(app);
      await User.findByIdAndDelete(user.id);

      const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(401);
      expect(res.body).toEqual({
        error: {
          code: 'UNAUTHORIZED',
          message: 'Authentication required',
        },
      });
    });
  });
});
