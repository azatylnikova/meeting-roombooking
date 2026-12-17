import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { ApiError } from '../../api/api-error';
import { AppProviders, createQueryClient } from '../../app/providers';
import { addDays, formatLocalDate } from '../../domain/time';
import { useBookings, useCreateBooking, useUpdateBooking } from './queries';

function setup(date: string) {
  const client = createQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <AppProviders client={client}>{children}</AppProviders>
  );
  return renderHook(() => ({ bookings: useBookings(date), create: useCreateBooking() }), {
    wrapper,
  });
}

describe('useCreateBooking', () => {
  const tomorrow = addDays(formatLocalDate(new Date()), 1);

  it('refetches bookings of the date after a successful create', async () => {
    const { result } = setup(tomorrow);
    await waitFor(() => expect(result.current.bookings.data).toHaveLength(2));

    await act(async () => {
      await result.current.create.mutateAsync({ date: tomorrow, start: '13:00', end: '14:00' });
    });

    await waitFor(() => expect(result.current.bookings.data).toHaveLength(3));
    expect(result.current.bookings.data?.map((b) => b.start)).toEqual(['10:00', '11:00', '13:00']);
  });

  it('refetches bookings even when the create fails with 409', async () => {
    const { result } = setup(tomorrow);
    await waitFor(() => expect(result.current.bookings.data).toHaveLength(2));
    const fetchesBefore = result.current.bookings.dataUpdatedAt;

    let error: unknown;
    await act(async () => {
      error = await result.current.create
        .mutateAsync({ date: tomorrow, start: '10:00', end: '11:00' })
        .catch((e: unknown) => e);
    });

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).isConflict).toBe(true);
    await waitFor(() =>
      expect(result.current.bookings.dataUpdatedAt).toBeGreaterThan(fetchesBefore),
    );
  });
});

describe('useUpdateBooking', () => {
  const tomorrow = addDays(formatLocalDate(new Date()), 1);

  it('refetches bookings of the date after an update', async () => {
    const client = createQueryClient();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <AppProviders client={client}>{children}</AppProviders>
    );
    const { result } = renderHook(
      () => ({ bookings: useBookings(tomorrow), update: useUpdateBooking() }),
      { wrapper },
    );
    await waitFor(() => expect(result.current.bookings.data).toHaveLength(2));

    await act(async () => {
      await result.current.update.mutateAsync({
        id: 'seed-8',
        date: tomorrow,
        patch: { start: '13:00', end: '14:00' },
      });
    });

    await waitFor(() =>
      expect(result.current.bookings.data?.map((b) => b.start)).toEqual(['10:00', '13:00']),
    );
  });
});
