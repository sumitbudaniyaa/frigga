import styles from './Skeleton.module.css';

export interface SkeletonProps {
  width?: string | number;
  height?: string | number;
  circle?: boolean;
  className?: string;
}

export function Skeleton({
  width = '100%',
  height = 16,
  circle = false,
  className = '',
}: SkeletonProps) {
  return (
    <span
      aria-hidden="true"
      style={{ width, height }}
      className={`${styles.skeleton} ${circle ? styles.circle : ''} ${className}`.trim()}
    />
  );
}
