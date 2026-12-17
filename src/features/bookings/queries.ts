import { useQuery } from '@tanstack/react-query';
import { bookingsApi } from '../../api/bookings-api';

export const bookingKeys = {
  all: ['bookings'] as const,
  byDate: (date: string) => ['bookings', date] as const,
};

/** Bookings of a date. No placeholderData: another day's bookings must never show. */
export function useBookings(date: string) {
  return useQuery({
    queryKey: bookingKeys.byDate(date),
    queryFn: ({ signal }) => bookingsApi.list(date, signal),
  });
}
