import { http, HttpResponse } from 'msw';
import { addDays, formatLocalDate } from '../domain/time';
import { server } from '../mocks/node';
import { ApiError } from './api-error';
import { bookingsApi } from './bookings-api';

describe('bookingsApi.list', () => {
  it('returns bookings of the date', async () => {
    const today = formatLocalDate(new Date());
    const list = await bookingsApi.list(today);
    expect(list.map((b) => b.start)).toEqual(['09:30', '12:00', '15:00', '16:30']);
    expect(list.every((b) => b.date === today)).toBe(true);
  });

  it('rejects with ApiError for an invalid date', async () => {
    const error = await bookingsApi.list('2026-02-30').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 400,
      code: 'VALIDATION_ERROR',
      body: { field: 'date' },
    });
  });

  it('rejects with NETWORK_ERROR when the network fails', async () => {
    server.use(http.get('/api/bookings', () => HttpResponse.error()));

    const error = await bookingsApi.list('2026-12-17').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 0, code: 'NETWORK_ERROR' });
  });

  it('passes the abort signal through', async () => {
    const controller = new AbortController();
    controller.abort();
    const error = await bookingsApi.list('2026-12-17', controller.signal).catch((e: unknown) => e);
    expect(error).toMatchObject({ name: 'AbortError' });
  });
});

describe('bookingsApi.create', () => {
  const today = () => formatLocalDate(new Date());
  const tomorrow = () => addDays(today(), 1);

  it('creates a booking and returns it with an id', async () => {
    const created = await bookingsApi.create({
      date: tomorrow(),
      start: '13:00',
      end: '14:00',
      title: 'Встреча',
    });
    expect(created).toMatchObject({
      date: tomorrow(),
      start: '13:00',
      end: '14:00',
      title: 'Встреча',
    });
    expect(typeof created.id).toBe('string');
  });

  it('rejects an overlapping booking with a conflict ApiError', async () => {
    const error = await bookingsApi
      .create({ date: tomorrow(), start: '10:00', end: '11:00' })
      .catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    const apiError = error as ApiError;
    expect(apiError.isConflict).toBe(true);
    expect(apiError.code).toBe('CONFLICT');
    expect(apiError.body?.conflictWith).toMatchObject({ id: 'seed-7' });
  });

  it('rejects a past date with 400 PAST_TIME', async () => {
    const error = await bookingsApi
      .create({ date: addDays(today(), -1), start: '10:00', end: '11:00' })
      .catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 400, code: 'PAST_TIME' });
  });
});

describe('bookingsApi.update', () => {
  const tomorrow = () => addDays(formatLocalDate(new Date()), 1);

  it('returns the updated booking', async () => {
    const updated = await bookingsApi.update('seed-8', { start: '13:00', end: '14:00' });
    expect(updated).toMatchObject({ id: 'seed-8', date: tomorrow(), start: '13:00', end: '14:00' });
  });

  it('rejects with a not-found ApiError for an unknown id', async () => {
    const error = await bookingsApi.update('nope', { title: 'x' }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).isNotFound).toBe(true);
  });
});

describe('bookingsApi.remove', () => {
  it('resolves to undefined on success', async () => {
    await expect(bookingsApi.remove('seed-7')).resolves.toBeUndefined();
  });

  it('rejects with a not-found ApiError for an unknown id', async () => {
    const error = await bookingsApi.remove('nope').catch((e: unknown) => e);
    expect((error as ApiError).isNotFound).toBe(true);
  });
});
