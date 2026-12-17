import { formatLocalDate } from '../domain/time';
import type { ApiErrorBody } from '../api/types';
import type { Booking } from '../domain/types';

const url = (query: string) => `${window.location.origin}/api/bookings${query}`;

describe('GET /api/bookings', () => {
  it('returns seed bookings of the date sorted by start', async () => {
    const today = formatLocalDate(new Date());
    const response = await fetch(url(`?date=${today}`));

    expect(response.status).toBe(200);
    const body = (await response.json()) as Booking[];
    expect(body).toHaveLength(4);
    expect(body.map((b) => b.start)).toEqual(['09:30', '12:00', '15:00', '16:30']);
  });

  it('responds 400 VALIDATION_ERROR without date', async () => {
    const response = await fetch(url(''));

    expect(response.status).toBe(400);
    const body = (await response.json()) as ApiErrorBody;
    expect(body.code).toBe('VALIDATION_ERROR');
    expect(body.field).toBe('date');
  });

  it('responds 400 for an invalid calendar date', async () => {
    const response = await fetch(url('?date=2026-02-30'));

    expect(response.status).toBe(400);
    const body = (await response.json()) as ApiErrorBody;
    expect(body.code).toBe('VALIDATION_ERROR');
    expect(body.field).toBe('date');
  });
});
