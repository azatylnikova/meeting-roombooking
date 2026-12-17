import type { Booking } from '../domain/types';
import { request } from './http';
import type { CreateBookingInput, UpdateBookingInput } from './types';

export interface BookingsApi {
  list(date: string, signal?: AbortSignal): Promise<Booking[]>;
  create(input: CreateBookingInput): Promise<Booking>;
  update(id: string, patch: UpdateBookingInput): Promise<Booking>;
}

export const bookingsApi: BookingsApi = {
  list(date, signal) {
    const params = new URLSearchParams({ date });
    return request<Booking[]>(`/api/bookings?${params.toString()}`, { signal });
  },

  create(input) {
    return request<Booking>('/api/bookings', { method: 'POST', body: JSON.stringify(input) });
  },

  update(id, patch) {
    return request<Booking>(`/api/bookings/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
  },
};
