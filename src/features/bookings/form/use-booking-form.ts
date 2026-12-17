import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import {
  bookingResolver,
  type BookingFormContext,
  type BookingFormValues,
} from './booking-resolver';

export const EMPTY_BOOKING_FORM: BookingFormValues = { start: '', end: '', title: '' };

export function useBookingForm(
  context: BookingFormContext,
  defaultValues: BookingFormValues = EMPTY_BOOKING_FORM,
) {
  const form = useForm<BookingFormValues, BookingFormContext>({
    mode: 'onChange',
    resolver: bookingResolver,
    context,
    defaultValues,
  });

  // The rules depend on the context (bookings, time), not only on the values:
  // re-validate when it changes so errors and isValid stay current.
  const { trigger } = form;
  const { date, existing, now, editingId } = context;
  useEffect(() => {
    void trigger();
  }, [trigger, date, existing, now, editingId]);

  return form;
}
