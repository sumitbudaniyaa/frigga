import mongoose from 'mongoose';
import {
  ACTIVE_STATUSES,
  RESPONDED_STATUSES,
  STATUSES,
  type ApplicationStatus,
  type SortField,
  type SortOption,
} from '../constants.js';
import {
  Application,
  type ApplicationDocument,
  type IStatusHistoryEntry,
} from '../models/Application.js';
import {
  isDateBeforeDay,
  startOfUtcDay,
  type CreateApplicationInput,
  type ListApplicationsQuery,
  type UpdateApplicationInput,
} from '../schemas/application.schema.js';
import { ApiError } from '../utils/ApiError.js';

export interface ApplicationDto {
  id: string;
  user: string;
  company: string;
  role: string;
  location?: string;
  jobUrl?: string;
  source?: string;
  salary?: string;
  status: ApplicationStatus;
  appliedDate?: Date;
  followUpDate?: Date;
  notes?: string;
  statusHistory?: IStatusHistoryEntry[];
  createdAt: Date;
  updatedAt: Date;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface WeeklyApplicationBucket {
  weekStart: string;
  count: number;
}

export interface UpcomingFollowUpItem {
  id: string;
  company: string;
  role: string;
  status: ApplicationStatus;
  followUpDate: Date;
}

export interface ApplicationStatsDto {
  total: number;
  byStatus: Record<ApplicationStatus, number>;
  responseRate: number;
  overdueFollowUps: number;
  upcomingFollowUps: UpcomingFollowUpItem[];
  weeklyApplications: WeeklyApplicationBucket[];
}

export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function addUtcDays(date: Date, days: number): Date {
  const result = new Date(date.getTime());
  result.setUTCDate(result.getUTCDate() + days);
  return result;
}

export function endOfUtcDay(date: Date): Date {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 23, 59, 59, 999),
  );
}

export function getMondayUtc(date: Date): Date {
  const day = date.getUTCDay();
  const diffToMonday = (day + 6) % 7;
  return addUtcDays(startOfUtcDay(date), -diffToMonday);
}

export function formatUtcDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function buildListFilter(
  userId: string,
  query: Pick<ListApplicationsQuery, 'status' | 'q' | 'followUp'>,
  now: Date = new Date(),
): Record<string, unknown> {
  const filter: Record<string, unknown> = {
    user: new mongoose.Types.ObjectId(userId),
  };

  if (query.q) {
    const regex = new RegExp(escapeRegex(query.q), 'i');
    filter.$or = [{ company: regex }, { role: regex }, { location: regex }];
  }

  if (query.followUp) {
    if (query.status) {
      filter.status = (ACTIVE_STATUSES as readonly string[]).includes(query.status)
        ? query.status
        : { $in: [] };
    } else {
      filter.status = { $in: [...ACTIVE_STATUSES] };
    }

    const todayStart = startOfUtcDay(now);
    if (query.followUp === 'overdue') {
      filter.followUpDate = { $lt: todayStart };
    } else {
      const upcomingEnd = endOfUtcDay(addUtcDays(todayStart, 7));
      filter.followUpDate = { $gte: todayStart, $lte: upcomingEnd };
    }
  } else if (query.status) {
    filter.status = query.status;
  }

  return filter;
}

export function parseSort(sort: SortOption = '-updatedAt'): Record<string, 1 | -1> {
  const descending = sort.startsWith('-');
  const field = (descending ? sort.slice(1) : sort) as SortField;
  const direction: 1 | -1 = descending ? -1 : 1;
  return {
    [field]: direction,
    _id: direction,
  };
}

export function buildWeeklyTrend(
  buckets: Array<{ _id: string; count: number }>,
  now: Date = new Date(),
  weeks = 8,
): WeeklyApplicationBucket[] {
  const countByWeek = new Map<string, number>();
  for (const bucket of buckets) {
    countByWeek.set(bucket._id, bucket.count);
  }

  const currentMonday = getMondayUtc(now);
  const trend: WeeklyApplicationBucket[] = [];
  for (let offset = weeks - 1; offset >= 0; offset -= 1) {
    const weekStart = formatUtcDate(addUtcDays(currentMonday, -7 * offset));
    trend.push({
      weekStart,
      count: countByWeek.get(weekStart) ?? 0,
    });
  }
  return trend;
}

function toApplicationDto(doc: ApplicationDocument, includeHistory: boolean): ApplicationDto {
  const dto: ApplicationDto = {
    id: String(doc._id),
    user: String(doc.user),
    company: doc.company,
    role: doc.role,
    status: doc.status,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };

  if (doc.location !== undefined) dto.location = doc.location;
  if (doc.jobUrl !== undefined) dto.jobUrl = doc.jobUrl;
  if (doc.source !== undefined) dto.source = doc.source;
  if (doc.salary !== undefined) dto.salary = doc.salary;
  if (doc.appliedDate !== undefined) dto.appliedDate = doc.appliedDate;
  if (doc.followUpDate !== undefined) dto.followUpDate = doc.followUpDate;
  if (doc.notes !== undefined) dto.notes = doc.notes;
  if (includeHistory) {
    dto.statusHistory = doc.statusHistory.map((entry) => ({
      status: entry.status,
      changedAt: entry.changedAt,
    }));
  }

  return dto;
}

export async function getOwnedApplicationDocument(
  userId: string,
  applicationId: string,
): Promise<ApplicationDocument> {
  // Always scope by user and return 404 (never 403) so application IDs cannot be probed.
  const doc = await Application.findOne({ _id: applicationId, user: userId });
  if (!doc) {
    throw ApiError.notFound('Application not found');
  }
  return doc;
}

export async function listApplications(
  userId: string,
  query: ListApplicationsQuery,
  now: Date = new Date(),
): Promise<{ items: ApplicationDto[]; pagination: PaginationMeta }> {
  const filter = buildListFilter(userId, query, now);
  const sort = parseSort(query.sort);
  const skip = (query.page - 1) * query.limit;

  const [docs, total] = await Promise.all([
    Application.find(filter).select('-statusHistory').sort(sort).skip(skip).limit(query.limit),
    Application.countDocuments(filter),
  ]);

  const totalPages = total === 0 ? 0 : Math.ceil(total / query.limit);

  return {
    items: docs.map((doc) => toApplicationDto(doc, false)),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages,
    },
  };
}

export async function getApplicationById(
  userId: string,
  applicationId: string,
): Promise<ApplicationDto> {
  const doc = await getOwnedApplicationDocument(userId, applicationId);
  return toApplicationDto(doc, true);
}

export async function createApplication(
  userId: string,
  input: CreateApplicationInput,
  now: Date = new Date(),
): Promise<ApplicationDto> {
  const effectiveAppliedDate = input.appliedDate ?? (input.status === 'applied' ? now : undefined);

  if (
    effectiveAppliedDate &&
    input.followUpDate &&
    isDateBeforeDay(input.followUpDate, effectiveAppliedDate)
  ) {
    throw ApiError.badRequest('Validation failed', {
      followUpDate: 'Follow-up date cannot be before applied date',
    });
  }

  const doc = new Application({
    ...input,
    user: userId,
  });
  await doc.save();

  return toApplicationDto(doc, true);
}

export async function updateApplication(
  userId: string,
  applicationId: string,
  input: UpdateApplicationInput,
  now: Date = new Date(),
): Promise<ApplicationDto> {
  const doc = await getOwnedApplicationDocument(userId, applicationId);

  const nextStatus = input.status ?? doc.status;
  const explicitAppliedDate =
    input.appliedDate === null ? undefined : (input.appliedDate ?? doc.appliedDate);
  const effectiveAppliedDate =
    nextStatus === 'applied' && !explicitAppliedDate ? now : explicitAppliedDate;
  const nextFollowUpDate =
    input.followUpDate === null ? undefined : (input.followUpDate ?? doc.followUpDate);

  if (
    effectiveAppliedDate &&
    nextFollowUpDate &&
    isDateBeforeDay(nextFollowUpDate, effectiveAppliedDate)
  ) {
    throw ApiError.badRequest('Validation failed', {
      followUpDate: 'Follow-up date cannot be before applied date',
    });
  }

  if (input.company !== undefined) doc.company = input.company;
  if (input.role !== undefined) doc.role = input.role;
  if (input.status !== undefined) doc.status = input.status;

  const optionalKeys = [
    'location',
    'jobUrl',
    'source',
    'salary',
    'appliedDate',
    'followUpDate',
    'notes',
  ] as const;

  for (const key of optionalKeys) {
    const value = input[key];
    if (value === null) {
      doc.set(key, undefined);
    } else if (value !== undefined) {
      doc.set(key, value);
    }
  }

  // Use load -> assign -> save() so Mongoose validators and statusHistory pre-save hooks run.
  await doc.save();
  return toApplicationDto(doc, true);
}

export async function deleteApplication(userId: string, applicationId: string): Promise<void> {
  const doc = await getOwnedApplicationDocument(userId, applicationId);
  await doc.deleteOne();
}

export async function getApplicationStats(
  userId: string,
  now: Date = new Date(),
): Promise<ApplicationStatsDto> {
  const userObjectId = new mongoose.Types.ObjectId(userId);
  const todayStart = startOfUtcDay(now);
  const currentMonday = getMondayUtc(now);
  const firstWeekStart = addUtcDays(currentMonday, -7 * 7);
  const nextWeekStart = addUtcDays(currentMonday, 7);

  const [statusRows, overdueFollowUps, upcomingDocs, weeklyBuckets] = await Promise.all([
    Application.aggregate<{ _id: ApplicationStatus; count: number }>([
      { $match: { user: userObjectId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Application.countDocuments({
      user: userObjectId,
      status: { $in: [...ACTIVE_STATUSES] },
      followUpDate: { $lt: todayStart },
    }),
    Application.find({
      user: userObjectId,
      status: { $in: [...ACTIVE_STATUSES] },
      followUpDate: { $gte: todayStart },
    })
      .select('company role status followUpDate')
      .sort({ followUpDate: 1, _id: 1 })
      .limit(5),
    Application.aggregate<{ _id: string; count: number }>([
      { $match: { user: userObjectId } },
      {
        $addFields: {
          activityDate: { $ifNull: ['$appliedDate', '$createdAt'] },
        },
      },
      {
        $match: {
          activityDate: {
            $gte: firstWeekStart,
            $lt: nextWeekStart,
          },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: '%Y-%m-%d',
              date: {
                $dateTrunc: {
                  date: '$activityDate',
                  unit: 'week',
                  startOfWeek: 'monday',
                  timezone: 'UTC',
                },
              },
              timezone: 'UTC',
            },
          },
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  const byStatus = Object.fromEntries(STATUSES.map((status) => [status, 0])) as Record<
    ApplicationStatus,
    number
  >;

  let total = 0;
  for (const row of statusRows) {
    byStatus[row._id] = row.count;
    total += row.count;
  }

  const respondedCount = RESPONDED_STATUSES.reduce((sum, status) => sum + byStatus[status], 0);
  const denominator = total - byStatus.wishlist;
  const responseRate =
    denominator === 0 ? 0 : Math.round((respondedCount / denominator) * 1000) / 10;

  const upcomingFollowUps: UpcomingFollowUpItem[] = upcomingDocs
    .filter((doc): doc is typeof doc & { followUpDate: Date } => doc.followUpDate instanceof Date)
    .map((doc) => ({
      id: String(doc._id),
      company: doc.company,
      role: doc.role,
      status: doc.status,
      followUpDate: doc.followUpDate,
    }));

  return {
    total,
    byStatus,
    responseRate,
    overdueFollowUps,
    upcomingFollowUps,
    weeklyApplications: buildWeeklyTrend(weeklyBuckets, now),
  };
}
