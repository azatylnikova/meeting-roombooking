import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { bookingsApi } from '../../api/bookings-api';
import type { CreateBookingInput, UpdateBookingInput } from '../../api/types';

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

export type UpdateBookingVariables = {
  id: string;
  /** Date of the booking, to refetch the right day. */
  date: string;
  patch: UpdateBookingInput;
};

/** Updates a booking; like create, refetches the date whatever the outcome. */
export function useUpdateBooking() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: UpdateBookingVariables) => bookingsApi.update(id, patch),
    onSettled: (_data, _error, { date }) =>
      queryClient.invalidateQueries({ queryKey: bookingKeys.byDate(date) }),
  });
}

export type DeleteBookingVariables = {
  id: string;
  /** Date of the booking, to refetch the right day. */
  date: string;
};

/** Deletes a booking; refetches the date whatever the outcome. */
export function useDeleteBooking() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id }: DeleteBookingVariables) => bookingsApi.remove(id),
    onSettled: (_data, _error, { date }) =>
      queryClient.invalidateQueries({ queryKey: bookingKeys.byDate(date) }),
  });
}
