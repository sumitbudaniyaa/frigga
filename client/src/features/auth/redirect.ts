import type { Location } from 'react-router-dom';

export function getRedirectPath(location: Location): string {
  const state = location.state as { from?: Location } | null;
  const from = state?.from;
  if (!from) {
    return '/';
  }
  return `${from.pathname}${from.search ?? ''}${from.hash ?? ''}`;
}
