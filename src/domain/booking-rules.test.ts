import {
  getBookingTimeState,
  isBookingLocked,
  normalizeTitle,
  validateBooking,
  type BookingDraft,
} from './booking-rules';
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

describe('normalizeTitle', () => {
  it('trims and drops empty titles', () => {
    expect(normalizeTitle('  a  ')).toBe('a');
    expect(normalizeTitle('   ')).toBeUndefined();
    expect(normalizeTitle('')).toBeUndefined();
    expect(normalizeTitle(undefined)).toBeUndefined();
  });
});

describe('validateBooking', () => {
  const TOMORROW = '2026-12-18';
  const ctx = { existing: [], now: NOW };

  const codes = (draft: BookingDraft) => validateBooking(draft, ctx).map((i) => i.code);
  const issues = (draft: BookingDraft) => validateBooking(draft, ctx);

  it('accepts a valid booking', () => {
    expect(issues({ date: TOMORROW, start: '10:00', end: '11:00', title: 'Ok' })).toEqual([]);
  });

  describe('R0: format', () => {
    it.each(['2026-02-30', '2026-13-01', '', '17.12.2026'])('invalid date %s', (date) => {
      expect(issues({ date, start: '10:00', end: '11:00' })).toEqual([
        { code: 'INVALID_DATE', field: 'date' },
      ]);
    });

    it('invalid start time is reported without cascading rules for it', () => {
      expect(issues({ date: TOMORROW, start: '9:00', end: '11:00' })).toEqual([
        { code: 'INVALID_TIME', field: 'start' },
      ]);
    });

    it('invalid end time is reported without cascading rules for it', () => {
      expect(issues({ date: TOMORROW, start: '10:00', end: '25:00' })).toEqual([
        { code: 'INVALID_TIME', field: 'end' },
      ]);
    });
  });

  describe('R1: alignment', () => {
    it('10:15 start → NOT_ALIGNED on start', () => {
      expect(issues({ date: TOMORROW, start: '10:15', end: '11:00' })).toContainEqual({
        code: 'NOT_ALIGNED',
        field: 'start',
      });
    });

    it('10:45 end → NOT_ALIGNED on end', () => {
      expect(issues({ date: TOMORROW, start: '10:00', end: '10:45' })).toContainEqual({
        code: 'NOT_ALIGNED',
        field: 'end',
      });
    });
  });

  describe('R2: working hours', () => {
    it('08:30–09:30 → OUTSIDE_WORKING_HOURS on start', () => {
      expect(issues({ date: TOMORROW, start: '08:30', end: '09:30' })).toEqual([
        { code: 'OUTSIDE_WORKING_HOURS', field: 'start' },
      ]);
    });

    it('09:00–09:30 is valid', () => {
      expect(codes({ date: TOMORROW, start: '09:00', end: '09:30' })).toEqual([]);
    });

    it('17:30–18:00 is valid', () => {
      expect(codes({ date: TOMORROW, start: '17:30', end: '18:00' })).toEqual([]);
    });

    it('17:30–18:30 → OUTSIDE_WORKING_HOURS on end', () => {
      expect(issues({ date: TOMORROW, start: '17:30', end: '18:30' })).toEqual([
        { code: 'OUTSIDE_WORKING_HOURS', field: 'end' },
      ]);
    });
  });

  describe('R3: order', () => {
    it.each([
      ['10:00', '10:00'],
      ['11:00', '10:00'],
    ])('%s–%s → START_NOT_BEFORE_END on end only', (start, end) => {
      expect(issues({ date: TOMORROW, start, end })).toEqual([
        { code: 'START_NOT_BEFORE_END', field: 'end' },
      ]);
    });
  });

  describe('R4/R5: duration', () => {
    it('30 minutes is valid', () => {
      expect(codes({ date: TOMORROW, start: '10:00', end: '10:30' })).toEqual([]);
    });

    it('120 minutes is valid', () => {
      expect(codes({ date: TOMORROW, start: '10:00', end: '12:00' })).toEqual([]);
    });

    it('150 minutes → TOO_LONG on end', () => {
      expect(issues({ date: TOMORROW, start: '10:00', end: '12:30' })).toEqual([
        { code: 'TOO_LONG', field: 'end' },
      ]);
    });

    it('under 30 minutes → TOO_SHORT on end (with misalignment)', () => {
      expect(codes({ date: TOMORROW, start: '10:00', end: '10:15' })).toEqual([
        'NOT_ALIGNED',
        'TOO_SHORT',
      ]);
    });
  });

  describe('R7: past', () => {
    it('yesterday → PAST_DATE on date', () => {
      expect(issues({ date: '2026-12-16', start: '10:00', end: '11:00' })).toEqual([
        { code: 'PAST_DATE', field: 'date' },
      ]);
    });

    it('today 10:00 at now 10:10 → PAST_TIME on start', () => {
      expect(issues({ date: '2026-12-17', start: '10:00', end: '11:00' })).toEqual([
        { code: 'PAST_TIME', field: 'start' },
      ]);
    });

    it('today 10:30 at now 10:10 is valid', () => {
      expect(codes({ date: '2026-12-17', start: '10:30', end: '11:00' })).toEqual([]);
    });

    it('tomorrow 09:00 is valid', () => {
      expect(codes({ date: TOMORROW, start: '09:00', end: '09:30' })).toEqual([]);
    });

    it('start exactly at now is in the past', () => {
      const result = validateBooking(
        { date: '2026-12-17', start: '10:00', end: '10:30' },
        { existing: [], now: new Date(2026, 11, 17, 10, 0) },
      );
      expect(result).toEqual([{ code: 'PAST_TIME', field: 'start' }]);
    });

    it('start one minute after now is allowed (09:59 → 10:00)', () => {
      const result = validateBooking(
        { date: '2026-12-17', start: '10:00', end: '10:30' },
        { existing: [], now: new Date(2026, 11, 17, 9, 59) },
      );
      expect(result).toEqual([]);
    });
  });

  describe('R10: title', () => {
    it('100 characters is valid', () => {
      expect(
        codes({ date: TOMORROW, start: '10:00', end: '11:00', title: 'a'.repeat(100) }),
      ).toEqual([]);
    });

    it('101 characters → TITLE_TOO_LONG', () => {
      expect(
        issues({ date: TOMORROW, start: '10:00', end: '11:00', title: 'a'.repeat(101) }),
      ).toEqual([{ code: 'TITLE_TOO_LONG', field: 'title' }]);
    });

    it('length is measured after trim', () => {
      expect(
        codes({ date: TOMORROW, start: '10:00', end: '11:00', title: `  ${'a'.repeat(100)}  ` }),
      ).toEqual([]);
    });

    it('whitespace-only title is fine', () => {
      expect(codes({ date: TOMORROW, start: '10:00', end: '11:00', title: '   ' })).toEqual([]);
    });
  });

  it('returns several violations together', () => {
    expect(
      issues({ date: '2026-12-16', start: '08:15', end: '12:00', title: 'a'.repeat(101) }),
    ).toEqual([
      { code: 'PAST_DATE', field: 'date' },
      { code: 'NOT_ALIGNED', field: 'start' },
      { code: 'OUTSIDE_WORKING_HOURS', field: 'start' },
      { code: 'TOO_LONG', field: 'end' },
      { code: 'TITLE_TOO_LONG', field: 'title' },
    ]);
  });
});
