import type { CSSProperties, ReactNode } from 'react';

export type BadgeTone = 'neutral' | 'accent' | 'warning' | 'success' | 'danger';

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: 'bg-[var(--status-wishlist-bg)] text-[var(--status-wishlist-text)]',
  accent: 'bg-[var(--status-applied-bg)] text-[var(--status-applied-text)]',
  warning: 'bg-[var(--status-interviewing-bg)] text-[var(--status-interviewing-text)]',
  success: 'bg-[var(--status-offer-bg)] text-[var(--status-offer-text)]',
  danger: 'bg-[var(--status-rejected-bg)] text-[var(--status-rejected-text)]',
};

export interface BadgeProps {
  tone?: BadgeTone;
  style?: CSSProperties;
  className?: string;
  children: ReactNode;
}

export function Badge({ tone = 'neutral', style, className = '', children }: BadgeProps) {
  return (
    <span
      style={style}
      className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs leading-[1.4] font-medium whitespace-nowrap ${TONE_CLASSES[tone]} ${className}`.trim()}
    >
      {children}
    </span>
  );
}
