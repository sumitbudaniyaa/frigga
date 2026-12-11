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
      className={`block animate-shimmer bg-[linear-gradient(90deg,rgba(55,53,47,0.06)_25%,rgba(55,53,47,0.11)_50%,rgba(55,53,47,0.06)_75%)] bg-[length:200%_100%] ${circle ? 'rounded-full' : 'rounded'} ${className}`.trim()}
    />
  );
}
