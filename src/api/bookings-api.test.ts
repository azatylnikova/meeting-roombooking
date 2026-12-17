import { http, HttpResponse } from 'msw';
import { formatLocalDate } from '../domain/time';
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
