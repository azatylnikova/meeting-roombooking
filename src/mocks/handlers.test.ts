import { addDays, formatLocalDate } from '../domain/time';
import type { ApiErrorBody } from '../api/types';
import { devControls } from './dev-controls';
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

describe('POST /api/bookings: overlaps', () => {
  const tomorrow = () => addDays(formatLocalDate(new Date()), 1);
  const post = (body: unknown) =>
    fetch(url(''), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

  it('responds 409 CONFLICT over a seed booking', async () => {
    const response = await post({ date: tomorrow(), start: '10:00', end: '11:00' });
    expect(response.status).toBe(409);
    const body = (await response.json()) as ApiErrorBody;
    expect(body.code).toBe('CONFLICT');
    expect(body.reason).toBe('OVERLAP');
    expect(body.conflictWith?.id).toBe('seed-7');
  });

  it('responds 409 for a partial overlap', async () => {
    const response = await post({ date: tomorrow(), start: '11:30', end: '12:30' });
    expect(response.status).toBe(409);
    expect(((await response.json()) as ApiErrorBody).conflictWith?.id).toBe('seed-8');
  });

  it('allows a booking touching the boundary', async () => {
    const response = await post({ date: tomorrow(), start: '12:00', end: '13:00' });
    expect(response.status).toBe(201);
  });

  it('reports other violations before an overlap', async () => {
    const response = await post({
      date: tomorrow(),
      start: '10:00',
      end: '11:00',
      title: 'a'.repeat(101),
    });
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ reason: 'TITLE_TOO_LONG' });
  });
});

describe('dev controls in handlers', () => {
  const today = () => formatLocalDate(new Date());
  const tomorrow = () => addDays(today(), 1);
  const post = (body: unknown) =>
    fetch(url(''), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

  it('failNext500 fails exactly one request', async () => {
    devControls.setFailNext500(true);
    const first = await fetch(url(`?date=${today()}`));
    expect(first.status).toBe(500);
    expect(await first.json()).toMatchObject({ code: 'INTERNAL' });

    const second = await fetch(url(`?date=${today()}`));
    expect(second.status).toBe(200);
  });

  it('failNextNetwork makes fetch reject once', async () => {
    devControls.setFailNextNetwork(true);
    await expect(fetch(url(`?date=${today()}`))).rejects.toThrow(TypeError);
    expect((await fetch(url(`?date=${today()}`))).status).toBe(200);
  });

  it('conflictNext + valid POST → 409 and a foreign booking is stored', async () => {
    devControls.setConflictNext(true);

    const response = await post({ date: tomorrow(), start: '13:00', end: '14:00', title: 'Моя' });

    expect(response.status).toBe(409);
    const body = (await response.json()) as ApiErrorBody;
    expect(body).toMatchObject({
      code: 'CONFLICT',
      conflictWith: {
        date: tomorrow(),
        start: '13:00',
        end: '13:30',
        title: 'Занято другим пользователем',
      },
    });
    const list = (await (await fetch(url(`?date=${tomorrow()}`))).json()) as Booking[];
    expect(list).toContainEqual(body.conflictWith);
    expect(list.some((b) => b.title === 'Моя')).toBe(false);
  });

  it('conflictNext + invalid POST → regular 400 and the flag is kept', async () => {
    devControls.setConflictNext(true);

    const invalid = await post({ date: tomorrow(), start: '10:15', end: '11:00' });
    expect(invalid.status).toBe(400);
    expect(devControls.getSnapshot().conflictNext).toBe(true);

    const valid = await post({ date: tomorrow(), start: '13:00', end: '14:00' });
    expect(valid.status).toBe(409);
  });
});
