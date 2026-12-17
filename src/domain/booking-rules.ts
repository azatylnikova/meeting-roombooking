import {
  MAX_DURATION_MIN,
  MIN_DURATION_MIN,
  SLOT_STEP_MIN,
  TITLE_MAX_LENGTH,
  WORK_DAY_END_MIN,
  WORK_DAY_START_MIN,
} from './constants';
import {
  compareDates,
  formatLocalDate,
  isValidDate,
  isValidTime,
  nowMinutes,
  toMinutes,
} from './time';
import type { Booking } from './types';

export type ValidationIssueCode =
  | 'INVALID_DATE'
  | 'INVALID_TIME'
  | 'NOT_ALIGNED'
  | 'OUTSIDE_WORKING_HOURS'
  | 'START_NOT_BEFORE_END'
  | 'TOO_SHORT'
  | 'TOO_LONG'
  | 'PAST_DATE'
  | 'PAST_TIME'
  | 'BOOKING_LOCKED'
  | 'OVERLAP'
  | 'TITLE_TOO_LONG';

export type ValidationField = 'date' | 'start' | 'end' | 'title';

export type ValidationIssue = {
  code: ValidationIssueCode;
  field?: ValidationField;
  conflictWith?: Booking;
};

export type BookingDraft = {
  date: string;
  start: string;
  end: string;
  title?: string;
};

export type ValidationContext = {
  existing: Booking[];
  now: Date;
  editingId?: string;
};

export type BookingTimeState = 'past' | 'ongoing' | 'upcoming';

/** Where the booking is relative to `now`: finished, in progress or still ahead. */
export function getBookingTimeState(b: Booking, now: Date): BookingTimeState {
  const dateVsToday = compareDates(b.date, formatLocalDate(now));
  if (dateVsToday < 0) return 'past';
  if (dateVsToday > 0) return 'upcoming';

  const current = nowMinutes(now);
  if (toMinutes(b.start) > current) return 'upcoming';
  return toMinutes(b.end) > current ? 'ongoing' : 'past';
}

/** R8: a booking that has started (or is on a past date) can no longer be changed. */
export function isBookingLocked(b: Booking, now: Date): boolean {
  return getBookingTimeState(b, now) !== 'upcoming';
}

type TimeRange = { start: string; end: string };

/** R6: strict overlap; bookings that only touch at a boundary do not overlap. */
export function isOverlapping(a: TimeRange, b: TimeRange): boolean {
  return toMinutes(a.start) < toMinutes(b.end) && toMinutes(b.start) < toMinutes(a.end);
}

/** First (by start) booking of the same date that overlaps the range, excluding `editingId` (R9). */
function findConflict(
  draft: BookingDraft,
  existing: Booking[],
  editingId: string | undefined,
): Booking | undefined {
  return existing
    .filter((b) => b.date === draft.date && b.id !== editingId && isOverlapping(draft, b))
    .sort((a, b) => toMinutes(a.start) - toMinutes(b.start))[0];
}

/** R10: trims the title; an empty result means "no title". */
export function normalizeTitle(t?: string): string | undefined {
  const trimmed = t?.trim();
  return trimmed ? trimmed : undefined;
}

/**
 * Checks a draft against the business rules and returns every violation.
 * Rules for a time field are skipped when its format is invalid, to avoid
 * cascades of meaningless errors.
 */
export function validateBooking(draft: BookingDraft, ctx: ValidationContext): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const dateOk = isValidDate(draft.date);
  const startOk = isValidTime(draft.start);
  const endOk = isValidTime(draft.end);

  // R0: format
  if (!dateOk) issues.push({ code: 'INVALID_DATE', field: 'date' });
  if (!startOk) issues.push({ code: 'INVALID_TIME', field: 'start' });
  if (!endOk) issues.push({ code: 'INVALID_TIME', field: 'end' });

  const start = startOk ? toMinutes(draft.start) : undefined;
  const end = endOk ? toMinutes(draft.end) : undefined;

  // R7: past
  if (dateOk) {
    const dateVsToday = compareDates(draft.date, formatLocalDate(ctx.now));
    if (dateVsToday < 0) {
      issues.push({ code: 'PAST_DATE', field: 'date' });
    } else if (dateVsToday === 0 && start !== undefined && start <= nowMinutes(ctx.now)) {
      issues.push({ code: 'PAST_TIME', field: 'start' });
    }
  }

  // R1: alignment
  if (start !== undefined && start % SLOT_STEP_MIN !== 0) {
    issues.push({ code: 'NOT_ALIGNED', field: 'start' });
  }
  if (end !== undefined && end % SLOT_STEP_MIN !== 0) {
    issues.push({ code: 'NOT_ALIGNED', field: 'end' });
  }

  // R2: working hours
  if (start !== undefined && start < WORK_DAY_START_MIN) {
    issues.push({ code: 'OUTSIDE_WORKING_HOURS', field: 'start' });
  }
  if (end !== undefined && end > WORK_DAY_END_MIN) {
    issues.push({ code: 'OUTSIDE_WORKING_HOURS', field: 'end' });
  }

  // R3–R5: order and duration
  if (start !== undefined && end !== undefined) {
    const duration = end - start;
    if (duration <= 0) {
      issues.push({ code: 'START_NOT_BEFORE_END', field: 'end' });
    } else if (duration < MIN_DURATION_MIN) {
      issues.push({ code: 'TOO_SHORT', field: 'end' });
    } else if (duration > MAX_DURATION_MIN) {
      issues.push({ code: 'TOO_LONG', field: 'end' });
    }
  }

  // R10: title
  const title = normalizeTitle(draft.title);
  if (title !== undefined && title.length > TITLE_MAX_LENGTH) {
    issues.push({ code: 'TITLE_TOO_LONG', field: 'title' });
  }

  // R6: overlap (R9: the edited booking is excluded); only for well-formed, ordered times
  const isAligned = (m: number) => m % SLOT_STEP_MIN === 0;
  const timesOk =
    start !== undefined && end !== undefined && start < end && isAligned(start) && isAligned(end);
  if (dateOk && timesOk) {
    const conflict = findConflict(draft, ctx.existing, ctx.editingId);
    if (conflict) {
      issues.push({ code: 'OVERLAP', field: 'start', conflictWith: conflict });
    }
  }

  return issues;
}
