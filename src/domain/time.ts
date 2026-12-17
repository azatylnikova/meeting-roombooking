const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

const pad2 = (n: number): string => String(n).padStart(2, '0');

/** Parses 'YYYY-MM-DD' into numeric parts without validating the calendar date. */
function parseDateParts(date: string): { year: number; month: number; day: number } {
  const match = DATE_RE.exec(date);
  if (!match) {
    throw new Error(`Invalid date format: ${date}`);
  }
  return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
}

/** '10:30' → 630. Expects a valid 'HH:mm' string. */
export function toMinutes(hhmm: string): number {
  const [hours = 0, minutes = 0] = hhmm.split(':').map(Number);
  return hours * 60 + minutes;
}

/** 630 → '10:30'. */
export function fromMinutes(min: number): string {
  return `${pad2(Math.floor(min / 60))}:${pad2(min % 60)}`;
}

export function isValidTime(s: string): boolean {
  return TIME_RE.test(s);
}

/** True when the string is 'YYYY-MM-DD' and denotes a real calendar date. */
export function isValidDate(s: string): boolean {
  if (!DATE_RE.test(s)) {
    return false;
  }
  const { year, month, day } = parseDateParts(s);
  const d = new Date(Date.UTC(year, month - 1, day));
  return d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 && d.getUTCDate() === day;
}

/** Local calendar date of the given moment (not UTC, so no toISOString). */
export function formatLocalDate(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

/** Calendar arithmetic in UTC to stay immune to DST shifts. */
export function addDays(date: string, n: number): string {
  const { year, month, day } = parseDateParts(date);
  const d = new Date(Date.UTC(year, month - 1, day) + n * MS_PER_DAY);
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
}

/** 'YYYY-MM-DD' strings sort lexicographically in calendar order. */
export function compareDates(a: string, b: string): -1 | 0 | 1 {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

export function nowMinutes(now: Date): number {
  return now.getHours() * 60 + now.getMinutes();
}

/** Local midnight of the given date; intended for display formatting. */
export function parseLocalDate(date: string): Date {
  const { year, month, day } = parseDateParts(date);
  return new Date(year, month - 1, day);
}
