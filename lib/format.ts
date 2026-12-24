import { formatDistanceToNow, parseISO } from 'date-fns';

export function relativeTime(value?: string): string {
  if (!value) return '—';
  try {
    return formatDistanceToNow(parseISO(value), { addSuffix: true });
  } catch {
    return '—';
  }
}
