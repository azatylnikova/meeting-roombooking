import { parseLocalDate } from '../domain/time';

const dayTitleFormatter = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long' });

/** '2026-12-17' → '17 декабря'. */
export function formatDayTitle(date: string): string {
  return dayTitleFormatter.format(parseLocalDate(date));
}
