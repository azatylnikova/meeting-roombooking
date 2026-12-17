import { compareDates, formatLocalDate, nowMinutes, toMinutes } from './time';
import type { Booking } from './types';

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
