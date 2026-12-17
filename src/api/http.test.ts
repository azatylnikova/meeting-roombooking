import { http, HttpResponse } from 'msw';
import { server } from '../mocks/node';
import { ApiError } from './api-error';
import { request } from './http';

describe('request', () => {
  it('returns parsed JSON for ok responses', async () => {
    server.use(http.get('/api/ping', () => HttpResponse.json({ pong: true })));
    await expect(request<{ pong: boolean }>('/api/ping')).resolves.toEqual({ pong: true });
  });

  it('sends JSON content type when a body is present', async () => {
    let contentType: string | null = null;
    server.use(
      http.post('/api/echo', async ({ request: req }) => {
        contentType = req.headers.get('Content-Type');
        return HttpResponse.json(await req.json());
      }),
    );

    const result = await request<{ a: number }>('/api/echo', {
      method: 'POST',
      body: JSON.stringify({ a: 1 }),
    });

    expect(result).toEqual({ a: 1 });
    expect(contentType).toBe('application/json');
  });

  it('returns undefined for 204', async () => {
    server.use(http.delete('/api/thing', () => new HttpResponse(null, { status: 204 })));
    await expect(request<undefined>('/api/thing', { method: 'DELETE' })).resolves.toBeUndefined();
  });

  it('maps an error body to ApiError with code and body', async () => {
    server.use(
      http.get('/api/fail', () =>
        HttpResponse.json({ code: 'NOT_FOUND', message: 'Booking not found' }, { status: 404 }),
      ),
    );

    const error = await request('/api/fail').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toBeInstanceOf(Error);
    expect(error).toMatchObject({
      name: 'ApiError',
      status: 404,
      code: 'NOT_FOUND',
      body: { code: 'NOT_FOUND', message: 'Booking not found' },
      isNotFound: true,
      isConflict: false,
    });
  });

  it('flags 409 as conflict', async () => {
    server.use(
      http.get('/api/conflict', () =>
        HttpResponse.json({ code: 'CONFLICT', message: 'Overlap' }, { status: 409 }),
      ),
    );
    const error = await request('/api/conflict').catch((e: unknown) => e);
    expect(error).toMatchObject({ isConflict: true, code: 'CONFLICT' });
  });

  it('maps a non-JSON error response to UNKNOWN', async () => {
    server.use(http.get('/api/broken', () => new HttpResponse('Oops', { status: 500 })));

    const error = await request('/api/broken').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 500, code: 'UNKNOWN', body: undefined });
  });

  it('maps a JSON error without code/message to UNKNOWN', async () => {
    server.use(http.get('/api/odd', () => HttpResponse.json({ foo: 1 }, { status: 500 })));
    const error = await request('/api/odd').catch((e: unknown) => e);
    expect(error).toMatchObject({ status: 500, code: 'UNKNOWN' });
  });

  it('maps a network failure to NETWORK_ERROR with status 0', async () => {
    server.use(http.get('/api/down', () => HttpResponse.error()));

    const error = await request('/api/down').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 0, code: 'NETWORK_ERROR' });
  });

  it('rethrows AbortError as is', async () => {
    server.use(http.get('/api/slow', () => HttpResponse.json([])));
    const controller = new AbortController();
    controller.abort();

    const error = await request('/api/slow', { signal: controller.signal }).catch(
      (e: unknown) => e,
    );

    expect(error).not.toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ name: 'AbortError' });
  });
});
