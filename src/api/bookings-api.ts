import type { Booking } from '../domain/types';
import { request } from './http';

export interface BookingsApi {
  list(date: string, signal?: AbortSignal): Promise<Booking[]>;
}

export const bookingsApi: BookingsApi = {
  list(date, signal) {
    const params = new URLSearchParams({ date });
    return request<Booking[]>(`/api/bookings?${params.toString()}`, { signal });
  },
};
