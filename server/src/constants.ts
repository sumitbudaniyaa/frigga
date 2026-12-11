export const STATUSES = [
  'wishlist',
  'applied',
  'interviewing',
  'offer',
  'rejected',
  'withdrawn',
] as const;

export type ApplicationStatus = (typeof STATUSES)[number];

export const RESPONDED_STATUSES = [
  'interviewing',
  'offer',
  'rejected',
] as const satisfies readonly ApplicationStatus[];

export const ACTIVE_STATUSES = [
  'applied',
  'interviewing',
] as const satisfies readonly ApplicationStatus[];

export const FOLLOW_UP_FILTERS = ['overdue', 'upcoming'] as const;

export type FollowUpFilter = (typeof FOLLOW_UP_FILTERS)[number];

export const SORT_FIELDS = [
  'updatedAt',
  'appliedDate',
  'followUpDate',
  'company',
  'createdAt',
] as const;

export type SortField = (typeof SORT_FIELDS)[number];

export const SORT_OPTIONS = [
  'updatedAt',
  '-updatedAt',
  'appliedDate',
  '-appliedDate',
  'followUpDate',
  '-followUpDate',
  'company',
  '-company',
  'createdAt',
  '-createdAt',
] as const;

export type SortOption = (typeof SORT_OPTIONS)[number];
