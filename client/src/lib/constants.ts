export const STATUSES = [
  'wishlist',
  'applied',
  'interviewing',
  'offer',
  'rejected',
  'withdrawn',
] as const;

export type ApplicationStatus = (typeof STATUSES)[number];

export interface StatusMeta {
  label: string;
  bg: string;
  text: string;
}

export const STATUS_META: Record<ApplicationStatus, StatusMeta> = {
  wishlist: {
    label: 'Wishlist',
    bg: 'var(--status-wishlist-bg)',
    text: 'var(--status-wishlist-text)',
  },
  applied: {
    label: 'Applied',
    bg: 'var(--status-applied-bg)',
    text: 'var(--status-applied-text)',
  },
  interviewing: {
    label: 'Interviewing',
    bg: 'var(--status-interviewing-bg)',
    text: 'var(--status-interviewing-text)',
  },
  offer: {
    label: 'Offer',
    bg: 'var(--status-offer-bg)',
    text: 'var(--status-offer-text)',
  },
  rejected: {
    label: 'Rejected',
    bg: 'var(--status-rejected-bg)',
    text: 'var(--status-rejected-text)',
  },
  withdrawn: {
    label: 'Withdrawn',
    bg: 'var(--status-withdrawn-bg)',
    text: 'var(--status-withdrawn-text)',
  },
};

export const SORT_OPTIONS = [
  { value: '-updatedAt', label: 'Recently updated' },
  { value: '-appliedDate', label: 'Applied date (newest)' },
  { value: 'appliedDate', label: 'Applied date (oldest)' },
  { value: 'followUpDate', label: 'Follow-up (soonest)' },
  { value: '-followUpDate', label: 'Follow-up (latest)' },
  { value: 'company', label: 'Company (A–Z)' },
  { value: '-company', label: 'Company (Z–A)' },
] as const;

export const FOLLOW_UP_OPTIONS = [
  { value: '', label: 'All follow-ups' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'upcoming', label: 'Due in next 7 days' },
] as const;

export const AUTH_TOKEN_STORAGE_KEY = 'applytrack_token';
