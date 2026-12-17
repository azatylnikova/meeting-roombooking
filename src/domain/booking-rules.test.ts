import { getBookingTimeState, isBookingLocked } from './booking-rules';
import type { Booking } from './types';

const NOW = new Date(2026, 11, 17, 10, 10);

const booking = (date: string, start: string, end: string): Booking => ({
  id: 'b',
  date,
  start,
  end,
});

describe('isBookingLocked / getBookingTimeState', () => {
  it.each([
    ['yesterday', booking('2026-12-16', '15:00', '16:00'), true, 'past'],
    ['today, already finished', booking('2026-12-17', '09:00', '10:00'), true, 'past'],
    ['today, ending exactly now', booking('2026-12-17', '09:10', '10:10'), true, 'past'],
    ['today, ongoing', booking('2026-12-17', '09:30', '10:30'), true, 'ongoing'],
    ['today, starting exactly now', booking('2026-12-17', '10:10', '10:40'), true, 'ongoing'],
    ['today, upcoming', booking('2026-12-17', '10:30', '11:00'), false, 'upcoming'],
    ['tomorrow', booking('2026-12-18', '09:00', '09:30'), false, 'upcoming'],
  ] as const)('%s', (_label, b, locked, state) => {
    expect(isBookingLocked(b, NOW)).toBe(locked);
    expect(getBookingTimeState(b, NOW)).toBe(state);
  });
});
