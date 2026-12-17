import { buildDaySlots, getEndOptions, getStartOptions } from './slots';
import type { Booking } from './types';

const NOW = new Date(2026, 11, 17, 10, 10);

describe('buildDaySlots', () => {
  it('builds 18 half-hour slots from 09:00 to 18:00', () => {
    const slots = buildDaySlots('2026-12-17', NOW);
    expect(slots).toHaveLength(18);
    expect(slots[0]).toMatchObject({ start: '09:00', end: '09:30' });
    expect(slots[17]).toMatchObject({ start: '17:30', end: '18:00' });
  });

  it('marks slots that already started today as past', () => {
    const slots = buildDaySlots('2026-12-17', NOW);
    const statusOf = (start: string) => slots.find((s) => s.start === start)?.status;
    expect(statusOf('09:00')).toBe('past');
    expect(statusOf('09:30')).toBe('past');
    expect(statusOf('10:00')).toBe('past');
    expect(statusOf('10:30')).toBe('free');
    expect(statusOf('17:30')).toBe('free');
  });

  it('marks all slots of a past date as past', () => {
    const slots = buildDaySlots('2026-12-16', NOW);
    expect(slots.every((s) => s.status === 'past')).toBe(true);
  });

  it('marks all slots of a future date as free', () => {
    const slots = buildDaySlots('2026-12-18', NOW);
    expect(slots.every((s) => s.status === 'free')).toBe(true);
  });

  it('treats a slot starting exactly now as past', () => {
    const slots = buildDaySlots('2026-12-17', new Date(2026, 11, 17, 10, 0));
    expect(slots.find((s) => s.start === '10:00')?.status).toBe('past');
    expect(slots.find((s) => s.start === '10:30')?.status).toBe('free');
  });
});

describe('time options', () => {
  const TODAY = '2026-12-17';
  const seedToday: Booking[] = [
    { id: 's3', date: TODAY, start: '09:30', end: '10:30' },
    { id: 's4', date: TODAY, start: '12:00', end: '13:00' },
    { id: 's5', date: TODAY, start: '15:00', end: '16:00' },
    { id: 's6', date: TODAY, start: '16:30', end: '18:00' },
  ];

  describe('getEndOptions', () => {
    it('is limited by the next booking', () => {
      expect(getEndOptions('13:00', TODAY, seedToday, NOW)).toEqual([
        '13:30',
        '14:00',
        '14:30',
        '15:00',
      ]);
    });

    it('is limited by the end of the working day', () => {
      expect(getEndOptions('17:00', '2026-12-18', [], NOW)).toEqual(['17:30', '18:00']);
    });

    it('is limited to 2 hours', () => {
      expect(getEndOptions('11:00', '2026-12-18', [], NOW)).toEqual([
        '11:30',
        '12:00',
        '12:30',
        '13:00',
      ]);
    });

    it('is limited by a booking starting right at the limit (10:00 → next at 11:00)', () => {
      const existing: Booking[] = [{ id: 'n', date: '2026-12-18', start: '11:00', end: '12:00' }];
      expect(getEndOptions('10:00', '2026-12-18', existing, NOW)).toEqual(['10:30', '11:00']);
    });

    it('ignores the edited booking itself', () => {
      const existing: Booking[] = [
        { id: 'me', date: '2026-12-18', start: '10:00', end: '11:00' },
        { id: 'next', date: '2026-12-18', start: '12:00', end: '13:00' },
      ];
      expect(getEndOptions('10:00', '2026-12-18', existing, NOW, 'me')).toEqual([
        '10:30',
        '11:00',
        '11:30',
        '12:00',
      ]);
    });

    it('ignores bookings of other dates', () => {
      const existing: Booking[] = [{ id: 'o', date: '2026-12-19', start: '11:00', end: '12:00' }];
      expect(getEndOptions('10:00', '2026-12-18', existing, NOW)).toHaveLength(4);
    });

    it.each(['', '9:00', '10:15'])('returns [] for invalid start %j', (start) => {
      expect(getEndOptions(start, '2026-12-18', [], NOW)).toEqual([]);
    });
  });

  describe('getStartOptions', () => {
    it('excludes past and booked values today', () => {
      expect(getStartOptions(TODAY, seedToday, NOW)).toEqual([
        '10:30',
        '11:00',
        '11:30',
        '13:00',
        '13:30',
        '14:00',
        '14:30',
        '16:00',
      ]);
    });

    it('offers all slots on a free future day', () => {
      const options = getStartOptions('2026-12-18', [], NOW);
      expect(options).toHaveLength(18);
      expect(options[0]).toBe('09:00');
      expect(options[17]).toBe('17:30');
    });

    it('offers nothing on a past date', () => {
      expect(getStartOptions('2026-12-16', [], NOW)).toEqual([]);
    });

    it('includes the slots of the edited booking', () => {
      const existing: Booking[] = [
        { id: 'me', date: '2026-12-18', start: '10:00', end: '11:00' },
        { id: 'other', date: '2026-12-18', start: '11:00', end: '12:00' },
      ];
      const options = getStartOptions('2026-12-18', existing, NOW, 'me');
      expect(options).toContain('10:00');
      expect(options).toContain('10:30');
      expect(options).not.toContain('11:00');
      expect(options).not.toContain('11:30');
    });
  });
});
