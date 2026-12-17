import { http, HttpResponse } from 'msw';
import type { ApiErrorBody } from '../api/types';
import { isValidDate } from '../domain/time';
import { bookingStore, type BookingStore } from './store';

const BOOKINGS_PATH = '/api/bookings';

export function errorResponse(status: number, body: ApiErrorBody) {
  return HttpResponse.json(body, { status });
}

function internalError() {
  return errorResponse(500, { code: 'INTERNAL', message: 'Internal server error' });
}

export function createHandlers(store: BookingStore) {
  return [
    http.get(BOOKINGS_PATH, ({ request }) => {
      try {
        const date = new URL(request.url).searchParams.get('date');
        if (date === null || !isValidDate(date)) {
          return errorResponse(400, {
            code: 'VALIDATION_ERROR',
            field: 'date',
            reason: 'INVALID_DATE',
            message: 'Query parameter "date" must be a valid YYYY-MM-DD date',
          });
        }
        return HttpResponse.json(store.listByDate(date));
      } catch {
        return internalError();
      }
    }),
  ];
}

export const handlers = createHandlers(bookingStore);
