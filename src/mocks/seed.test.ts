import { createSeed } from './seed';
import type { Booking } from '../domain/types';

const TODAY = '2026-12-17';

const minutes = (hhmm: string): number => {
  const [h = 0, m = 0] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

describe('createSeed', () => {
  const seed = createSeed(TODAY);

  it('spreads bookings over yesterday, today and tomorrow', () => {
    const countOn = (date: string) => seed.filter((b) => b.date === date).length;
    expect(countOn('2026-12-16')).toBe(2);
    expect(countOn('2026-12-17')).toBe(4);
    expect(countOn('2026-12-18')).toBe(2);
    expect(seed).toHaveLength(8);
  });

  it('uses deterministic ids seed-1 … seed-8', () => {
    expect(seed.map((b) => b.id)).toEqual([
      'seed-1',
      'seed-2',
      'seed-3',
      'seed-4',
      'seed-5',
      'seed-6',
      'seed-7',
      'seed-8',
    ]);
  });

  it.each(createSeed(TODAY).map((b) => [b.id, b] as const))(
    '%s is aligned, within working hours and 30–120 min long',
    (_id, booking: Booking) => {
      const start = minutes(booking.start);
      const end = minutes(booking.end);
      expect(start % 30).toBe(0);
      expect(end % 30).toBe(0);
      expect(start).toBeGreaterThanOrEqual(9 * 60);
      expect(end).toBeLessThanOrEqual(18 * 60);
      expect(end - start).toBeGreaterThanOrEqual(30);
      expect(end - start).toBeLessThanOrEqual(120);
    },
  );

  it('has no overlaps within a day (touching boundaries is fine)', () => {
    for (const a of seed) {
      for (const b of seed) {
        if (a.id === b.id || a.date !== b.date) continue;
        const overlaps = minutes(a.start) < minutes(b.end) && minutes(b.start) < minutes(a.end);
        expect(overlaps, `${a.id} overlaps ${b.id}`).toBe(false);
      }
    }
  });

  it('includes a pair touching at the boundary tomorrow', () => {
    const tomorrow = seed.filter((b) => b.date === '2026-12-18');
    expect(tomorrow.map((b) => [b.start, b.end])).toEqual([
      ['10:00', '11:00'],
      ['11:00', '12:00'],
    ]);
  });

  it('leaves one booking today without a title', () => {
    const untitled = seed.filter((b) => b.date === TODAY && b.title === undefined);
    expect(untitled).toHaveLength(1);
    expect(untitled[0]).toMatchObject({ start: '15:00', end: '16:00' });
  });
});
