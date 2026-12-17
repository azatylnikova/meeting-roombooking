import { buildDaySlots } from './slots';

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
