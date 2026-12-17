import { MAX_DURATION_MIN, SLOT_STEP_MIN, WORK_DAY_END_MIN, WORK_DAY_START_MIN } from './constants';
import {
  compareDates,
  formatLocalDate,
  fromMinutes,
  isValidTime,
  nowMinutes,
  toMinutes,
} from './time';
import type { Booking, DaySlot } from './types';

/** Half-hour slots of the working day; a slot is past once its start has been reached. */
export function buildDaySlots(date: string, now: Date): DaySlot[] {
  const dateVsToday = compareDates(date, formatLocalDate(now));
  const currentMinutes = nowMinutes(now);
  const slots: DaySlot[] = [];

  for (let start = WORK_DAY_START_MIN; start < WORK_DAY_END_MIN; start += SLOT_STEP_MIN) {
    const isPast = dateVsToday < 0 || (dateVsToday === 0 && start <= currentMinutes);
    slots.push({
      start: fromMinutes(start),
      end: fromMinutes(start + SLOT_STEP_MIN),
      status: isPast ? 'past' : 'free',
    });
  }

  return slots;
}

/** Bookings of `date` that the user may collide with (the edited one is excluded). */
function otherBookings(date: string, existing: Booking[], editingId?: string): Booking[] {
  return existing.filter((b) => b.date === date && b.id !== editingId);
}

/** Start times that are aligned, not in the past and not inside another booking. */
export function getStartOptions(
  date: string,
  existing: Booking[],
  now: Date,
  editingId?: string,
): string[] {
  const others = otherBookings(date, existing, editingId);
  const isInsideBooking = (min: number) =>
    others.some((b) => toMinutes(b.start) <= min && min < toMinutes(b.end));

  return buildDaySlots(date, now)
    .filter((slot) => slot.status === 'free' && !isInsideBooking(toMinutes(slot.start)))
    .map((slot) => slot.start);
}

/**
 * End times for `start`: start+30 … min(start+120, 18:00, next booking's start), step 30.
 * Empty for an invalid or misaligned start.
 */
export function getEndOptions(
  start: string,
  date: string,
  existing: Booking[],
  _now: Date,
  editingId?: string,
): string[] {
  if (!isValidTime(start) || toMinutes(start) % SLOT_STEP_MIN !== 0) {
    return [];
  }
  const startMin = toMinutes(start);
  const nextBookingStart = otherBookings(date, existing, editingId)
    .map((b) => toMinutes(b.start))
    .filter((min) => min >= startMin)
    .reduce((min, value) => Math.min(min, value), Infinity);
  const limit = Math.min(startMin + MAX_DURATION_MIN, WORK_DAY_END_MIN, nextBookingStart);

  const options: string[] = [];
  for (let end = startMin + SLOT_STEP_MIN; end <= limit; end += SLOT_STEP_MIN) {
    options.push(fromMinutes(end));
  }
  return options;
}
