const SIZE_CLASSES = {
  sm: 'h-3.5 w-3.5 border-2',
  md: 'h-[18px] w-[18px] border-2',
  lg: 'h-6 w-6 border-[2.5px]',
} as const;

export interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  label?: string;
  decorative?: boolean;
  className?: string;
}

export function Spinner({
  size = 'md',
  label = 'Loading',
  decorative = false,
  className = '',
}: SpinnerProps) {
  return (
    <span
      role={decorative ? undefined : 'status'}
      aria-label={decorative ? undefined : label}
      aria-hidden={decorative || undefined}
      className={`inline-block shrink-0 animate-spin rounded-full border-solid border-current border-r-transparent ${SIZE_CLASSES[size]} ${className}`.trim()}
    />
  );
}
