import type { CSSProperties, ReactNode } from 'react';
import styles from './Badge.module.css';

export type BadgeTone = 'neutral' | 'accent' | 'warning' | 'success' | 'danger';

export interface BadgeProps {
  tone?: BadgeTone;
  style?: CSSProperties;
  className?: string;
  children: ReactNode;
}

export function Badge({ tone = 'neutral', style, className = '', children }: BadgeProps) {
  return (
    <span style={style} className={`${styles.badge} ${styles[tone]} ${className}`.trim()}>
      {children}
    </span>
  );
}
