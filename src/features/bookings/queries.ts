import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { bookingsApi } from '../../api/bookings-api';
import type { CreateBookingInput } from '../../api/types';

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

/**
 * Creates a booking. No optimistic update (the server may answer 409);
 * the date is refetched on success and on error alike.
 */
export function useCreateBooking() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateBookingInput) => bookingsApi.create(input),
    onSettled: (_data, _error, input) =>
      queryClient.invalidateQueries({ queryKey: bookingKeys.byDate(input.date) }),
  });
}
