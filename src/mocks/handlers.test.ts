import { addDays, formatLocalDate } from '../domain/time';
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

describe('POST /api/bookings', () => {
  const today = () => formatLocalDate(new Date());
  const tomorrow = () => addDays(today(), 1);

  const post = (body: unknown) =>
    fetch(url(''), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    });

  it('creates a valid booking and returns 201', async () => {
    const response = await post({
      date: tomorrow(),
      start: '13:00',
      end: '14:00',
      title: 'Встреча',
    });

    expect(response.status).toBe(201);
    const created = (await response.json()) as Booking;
    expect(created).toMatchObject({
      date: tomorrow(),
      start: '13:00',
      end: '14:00',
      title: 'Встреча',
    });
    expect(typeof created.id).toBe('string');

    const list = (await (await fetch(url(`?date=${tomorrow()}`))).json()) as Booking[];
    expect(list).toContainEqual(created);
  });

  it('rejects a misaligned start with 400 NOT_ALIGNED', async () => {
    const response = await post({ date: tomorrow(), start: '10:15', end: '11:00' });
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      code: 'VALIDATION_ERROR',
      reason: 'NOT_ALIGNED',
      field: 'start',
    });
  });

  it('rejects a past date with 400 PAST_TIME / PAST_DATE', async () => {
    const response = await post({ date: addDays(today(), -1), start: '10:00', end: '11:00' });
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ code: 'PAST_TIME', reason: 'PAST_DATE' });
  });

  it('rejects a 101-character title', async () => {
    const response = await post({
      date: tomorrow(),
      start: '13:00',
      end: '14:00',
      title: 'a'.repeat(101),
    });
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      code: 'VALIDATION_ERROR',
      reason: 'TITLE_TOO_LONG',
      field: 'title',
    });
  });

  it('stores a trimmed title', async () => {
    const response = await post({
      date: tomorrow(),
      start: '13:00',
      end: '14:00',
      title: '  Тест  ',
    });
    expect(response.status).toBe(201);
    expect(((await response.json()) as Booking).title).toBe('Тест');
  });

  it('does not store a blank title', async () => {
    const response = await post({ date: tomorrow(), start: '13:00', end: '14:00', title: '   ' });
    expect(response.status).toBe(201);
    expect(await response.json()).not.toHaveProperty('title');
  });

  it('rejects invalid JSON with 400 VALIDATION_ERROR', async () => {
    const response = await post('{oops');
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  it('rejects a body of the wrong shape with 400 VALIDATION_ERROR', async () => {
    const response = await post({ date: tomorrow(), start: 10, end: '11:00' });
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ code: 'VALIDATION_ERROR' });
  });
});
