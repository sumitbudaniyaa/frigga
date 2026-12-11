function parseDateInput(value?: string | Date | null): Date | null {
  if (!value) {
    return null;
  }
  const parsed = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }
  return parsed;
}

function utcDayEpoch(date: Date): number {
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function formatDate(value?: string | Date | null): string {
  const date = parseDateInput(value);
  if (!date) {
    return '—';
  }
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export function formatDateTime(value?: string | Date | null): string {
  const date = parseDateInput(value);
  if (!date) {
    return '—';
  }
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function toDateInputValue(value?: string | Date | null): string {
  const date = parseDateInput(value);
  if (!date) {
    return '';
  }
  return date.toISOString().slice(0, 10);
}

export interface RelativeFollowUp {
  text: string;
  tone: 'overdue' | 'today' | 'upcoming' | 'normal';
}

export function formatRelativeFollowUp(
  value?: string | Date | null,
  now: Date = new Date(),
): RelativeFollowUp | null {
  const date = parseDateInput(value);
  if (!date) {
    return null;
  }

  const diffDays = Math.round((utcDayEpoch(date) - utcDayEpoch(now)) / MS_PER_DAY);

  if (diffDays < 0) {
    const overdueDays = Math.abs(diffDays);
    return {
      text: overdueDays === 1 ? '1 day overdue' : `${overdueDays} days overdue`,
      tone: 'overdue',
    };
  }

  if (diffDays === 0) {
    return { text: 'Due today', tone: 'today' };
  }

  if (diffDays === 1) {
    return { text: 'In 1 day', tone: 'upcoming' };
  }

  if (diffDays <= 7) {
    return { text: `In ${diffDays} days`, tone: 'upcoming' };
  }

  return { text: `In ${diffDays} days`, tone: 'normal' };
}
