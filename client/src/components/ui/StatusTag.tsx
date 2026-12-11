import { STATUS_META, type ApplicationStatus } from '../../lib/constants';
import { Badge } from './Badge';

export interface StatusTagProps {
  status: ApplicationStatus;
  className?: string;
}

export function StatusTag({ status, className }: StatusTagProps) {
  const meta = STATUS_META[status];

  return (
    <Badge
      className={className}
      style={{
        backgroundColor: meta.bg,
        color: meta.text,
      }}
    >
      {meta.label}
    </Badge>
  );
}
