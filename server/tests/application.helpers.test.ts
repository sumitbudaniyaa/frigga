import mongoose from 'mongoose';
import { describe, expect, it } from 'vitest';
import { ACTIVE_STATUSES } from '../src/constants.js';
import { isDateBeforeDay, isHttpUrl } from '../src/schemas/application.schema.js';
import {
  buildListFilter,
  buildWeeklyTrend,
  escapeRegex,
  parseSort,
} from '../src/services/application.service.js';

const FIXED_NOW = new Date('2026-12-11T15:30:00.000Z'); // Friday; Monday of week = 2026-12-07
const USER_ID = '674f1234567890abcdef1234';

describe('application pure helpers', () => {
  describe('escapeRegex', () => {
    it('escapes regex metacharacters so search strings match literally', () => {
      expect(escapeRegex('C++ (Senior) [Remote]? $100k*')).toBe(
        'C\\+\\+ \\(Senior\\) \\[Remote\\]\\? \\$100k\\*',
      );
    });
  });

  describe('isHttpUrl and isDateBeforeDay', () => {
    it('allows only http and https URLs', () => {
      expect(isHttpUrl('https://jobs.example.com/123')).toBe(true);
      expect(isHttpUrl('http://localhost:3000/job')).toBe(true);
      expect(isHttpUrl('javascript:alert(1)')).toBe(false);
      expect(isHttpUrl('ftp://files.example.com')).toBe(false);
      expect(isHttpUrl('not-a-url')).toBe(false);
    });

    it('compares calendar days in UTC rather than intra-day timestamps', () => {
      const sameDayMidnight = new Date('2026-12-11T00:00:00.000Z');
      const sameDayEvening = new Date('2026-12-11T23:00:00.000Z');
      const previousDay = new Date('2026-12-10T23:59:59.000Z');

      expect(isDateBeforeDay(sameDayMidnight, sameDayEvening)).toBe(false);
      expect(isDateBeforeDay(previousDay, sameDayMidnight)).toBe(true);
    });
  });

  describe('buildListFilter', () => {
    it('always scopes by user ObjectId and builds escaped case-insensitive search', () => {
      const filter = buildListFilter(USER_ID, { q: 'C++' }, FIXED_NOW);

      expect(filter.user).toEqual(new mongoose.Types.ObjectId(USER_ID));
      expect(filter.$or).toHaveLength(3);
      const regex = (filter.$or as Array<{ company: RegExp }>)[0]?.company;
      expect(regex).toBeInstanceOf(RegExp);
      expect(regex?.flags).toBe('i');
      expect(regex?.test('Senior C++ Engineer')).toBe(true);
    });

    it('builds overdue filter using UTC start of today and active statuses', () => {
      const filter = buildListFilter(USER_ID, { followUp: 'overdue' }, FIXED_NOW);

      expect(filter.status).toEqual({ $in: [...ACTIVE_STATUSES] });
      expect(filter.followUpDate).toEqual({
        $lt: new Date('2026-12-11T00:00:00.000Z'),
      });
    });

    it('builds upcoming filter covering today through +7 days inclusive', () => {
      const filter = buildListFilter(USER_ID, { followUp: 'upcoming' }, FIXED_NOW);

      expect(filter.status).toEqual({ $in: [...ACTIVE_STATUSES] });
      expect(filter.followUpDate).toEqual({
        $gte: new Date('2026-12-11T00:00:00.000Z'),
        $lte: new Date('2026-12-18T23:59:59.999Z'),
      });
    });

    it('intersects followUp active-status requirement with an explicit status filter', () => {
      const activeCombo = buildListFilter(
        USER_ID,
        { status: 'interviewing', followUp: 'overdue' },
        FIXED_NOW,
      );
      expect(activeCombo.status).toBe('interviewing');

      const inactiveCombo = buildListFilter(
        USER_ID,
        { status: 'wishlist', followUp: 'overdue' },
        FIXED_NOW,
      );
      expect(inactiveCombo.status).toEqual({ $in: [] });
    });
  });

  describe('parseSort', () => {
    it('parses ascending and descending sort options with _id tiebreaker', () => {
      expect(parseSort('company')).toEqual({ company: 1, _id: 1 });
      expect(parseSort('-updatedAt')).toEqual({ updatedAt: -1, _id: -1 });
      expect(parseSort()).toEqual({ updatedAt: -1, _id: -1 });
    });
  });

  describe('buildWeeklyTrend', () => {
    it('builds 8 Monday-start week buckets ordered oldest to newest', () => {
      const trend = buildWeeklyTrend(
        [
          { _id: '2026-10-19', count: 2 },
          { _id: '2026-11-30', count: 4 },
          { _id: '2026-12-07', count: 1 },
        ],
        FIXED_NOW,
      );

      expect(trend).toEqual([
        { weekStart: '2026-10-19', count: 2 },
        { weekStart: '2026-10-26', count: 0 },
        { weekStart: '2026-11-02', count: 0 },
        { weekStart: '2026-11-09', count: 0 },
        { weekStart: '2026-11-16', count: 0 },
        { weekStart: '2026-11-23', count: 0 },
        { weekStart: '2026-11-30', count: 4 },
        { weekStart: '2026-12-07', count: 1 },
      ]);
    });
  });
});
