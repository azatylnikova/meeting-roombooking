import { useEffect, useRef, useState, type Ref } from 'react';
import { ApiError } from '../../../../api/api-error';
import { normalizeTitle } from '../../../../domain/booking-rules';
import type { Booking } from '../../../../domain/types';
import { ru } from '../../../../i18n/ru';
import { getErrorMessage } from '../../error-messages';
import type { BookingFormValues } from '../../form/booking-resolver';
import { useCreateBooking } from '../../queries';
import { BookingForm, type BookingFormHandle } from '../BookingForm/BookingForm';
import styles from './BookingPanel.module.css';

const STATUS_TIMEOUT_MS = 4000;

type BookingPanelProps = {
  formRef?: Ref<BookingFormHandle>;
  date: string;
  now: Date;
  /** Bookings of the date; undefined while the schedule is loading or failed. */
  bookings: Booking[] | undefined;
  isSchedulePending: boolean;
  /** Called with the id of a freshly saved booking, to highlight it. */
  onSaved?: (id: string) => void;
  /** Called with the clashing booking's id after a 409, and with null once resolved. */
  onConflict?: (id: string | null) => void;
};

export function BookingPanel({
  formRef,
  date,
  now,
  bookings,
  isSchedulePending,
  onSaved,
  onConflict,
}: BookingPanelProps) {
  const createBooking = useCreateBooking();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    if (status === null) return;
    const timeoutId = setTimeout(() => setStatus(null), STATUS_TIMEOUT_MS);
    return () => clearTimeout(timeoutId);
  }, [status]);

  const handleSubmit = async (values: BookingFormValues): Promise<boolean> => {
    setStatus(null);
    onConflict?.(null);
    try {
      const created = await createBooking.mutateAsync({
        date,
        start: values.start,
        end: values.end,
        title: normalizeTitle(values.title),
      });
      setStatus(ru.status.created(created.start, created.end));
      onSaved?.(created.id);
      headingRef.current?.focus();
      return true;
    } catch (error) {
      // The error is rendered from the mutation state; the form keeps its values.
      // On 409 the date is refetched (onSettled), so client validation then shows OVERLAP.
      if (error instanceof ApiError && error.isConflict) {
        onConflict?.(error.body?.conflictWith?.id ?? null);
      }
      return false;
    }
  };

  const { error: mutationError, reset: resetMutation } = createBooking;
  const isConflict = mutationError instanceof ApiError && mutationError.isConflict;

  const handleValuesChange = (field: keyof BookingFormValues) => {
    if (!mutationError) return;
    // A conflict concerns the time only: it stays until start or end changes.
    if (isConflict && field === 'title') return;
    resetMutation();
    if (isConflict) onConflict?.(null);
  };

  return (
    <div className={styles.panel}>
      <h2 id="panel-title" ref={headingRef} tabIndex={-1} className={styles.title}>
        {ru.panel.createTitle}
      </h2>

      <div role="status" aria-live="polite" className={styles.status}>
        {status}
      </div>

      {mutationError && (
        <div role="alert" className={styles.alert}>
          {getErrorMessage(mutationError)}
        </div>
      )}

      <BookingForm
        ref={formRef}
        date={date}
        now={now}
        bookings={bookings}
        isSchedulePending={isSchedulePending}
        onSubmit={handleSubmit}
        isSubmitting={createBooking.isPending}
        onValuesChange={handleValuesChange}
      />
    </div>
  );
}
