import { useEffect, useId, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { SLOT_STEP_MIN, TITLE_MAX_LENGTH } from '../../../../domain/constants';
import { getEndOptions, getStartOptions } from '../../../../domain/slots';
import { compareDates, formatLocalDate, fromMinutes, toMinutes } from '../../../../domain/time';
import type { Booking } from '../../../../domain/types';
import { ru } from '../../../../i18n/ru';
import type { BookingFormValues } from '../../form/booking-resolver';
import { useBookingForm } from '../../form/use-booking-form';
import { withCurrentValue } from './time-options';
import styles from './BookingForm.module.css';

export type BookingFormHandle = {
  /** Picks a start (e.g. from a grid slot), derives the end and focuses the end select. */
  selectStart: (start: string) => void;
};

type BookingFormProps = {
  ref?: Ref<BookingFormHandle>;
  date: string;
  now: Date;
  /** Bookings of the date; undefined while the schedule is not available. */
  bookings: Booking[] | undefined;
  isSchedulePending?: boolean;
};

const NO_BOOKINGS: Booking[] = [];

/** Keeps `currentEnd` if still allowed, else start+30, else the first allowed end. */
function pickEnd(start: string, currentEnd: string, endOptions: string[]): string {
  if (endOptions.includes(currentEnd)) return currentEnd;
  const defaultEnd = fromMinutes(toMinutes(start) + SLOT_STEP_MIN);
  if (endOptions.includes(defaultEnd)) return defaultEnd;
  return endOptions[0] ?? '';
}

const setOptions = { shouldValidate: true, shouldDirty: true, shouldTouch: true } as const;

export function BookingForm({
  ref,
  date,
  now,
  bookings,
  isSchedulePending = false,
}: BookingFormProps) {
  const ids = {
    start: useId(),
    startError: useId(),
    end: useId(),
    endError: useId(),
    title: useId(),
    titleError: useId(),
    counter: useId(),
  };
  const existing = bookings ?? NO_BOOKINGS;
  const isPastDate = compareDates(date, formatLocalDate(now)) < 0;

  const { watch, setValue, formState } = useBookingForm({ date, existing, now });
  const { errors, touchedFields, isSubmitted, isValid } = formState;
  const { start, end, title } = watch();

  const endSelectRef = useRef<HTMLSelectElement>(null);
  const [focusEndRequest, setFocusEndRequest] = useState(0);
  useEffect(() => {
    // Runs after the render that enabled the end select.
    if (focusEndRequest > 0) endSelectRef.current?.focus();
  }, [focusEndRequest]);

  const startOptions = withCurrentValue(getStartOptions(date, existing, now), start);
  const endOptions = withCurrentValue(getEndOptions(start, date, existing, now), end);

  const applyStart = (nextStart: string) => {
    setValue('start', nextStart, setOptions);
    setValue(
      'end',
      pickEnd(nextStart, end, getEndOptions(nextStart, date, existing, now)),
      setOptions,
    );
  };

  useImperativeHandle(ref, () => ({
    selectStart(nextStart) {
      applyStart(nextStart);
      setFocusEndRequest((n) => n + 1);
    },
  }));

  const visibleError = (field: keyof BookingFormValues) =>
    touchedFields[field] || isSubmitted ? errors[field]?.message : undefined;
  const startError = visibleError('start');
  const endError = visibleError('end');
  const titleError = visibleError('title');
  const rootError = isSubmitted ? errors.root?.message : undefined;

  const isScheduleMissing = bookings === undefined;
  const canSubmit = isValid && !isScheduleMissing && !isPastDate;

  const describedBy = (...idList: (string | false)[]) =>
    idList.filter(Boolean).join(' ') || undefined;

  return (
    <form className={styles.form} noValidate onSubmit={(event) => event.preventDefault()}>
      {isPastDate && <p className={styles.note}>{ru.form.pastDate}</p>}
      {!isPastDate && isSchedulePending && <p className={styles.note}>{ru.form.waitForSchedule}</p>}

      <div className={styles.row}>
        <div className={styles.field}>
          <label htmlFor={ids.start}>{ru.form.start}</label>
          <select
            id={ids.start}
            className={styles.control}
            value={start}
            disabled={isPastDate}
            aria-invalid={startError ? true : undefined}
            aria-describedby={describedBy(!!startError && ids.startError)}
            onChange={(event) => applyStart(event.target.value)}
          >
            <option value="">{ru.form.choose}</option>
            {startOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          {startError && (
            <p id={ids.startError} className={styles.error}>
              {startError}
            </p>
          )}
        </div>

        <div className={styles.field}>
          <label htmlFor={ids.end}>{ru.form.end}</label>
          <select
            id={ids.end}
            ref={endSelectRef}
            className={styles.control}
            value={end}
            disabled={isPastDate || start === ''}
            aria-invalid={endError ? true : undefined}
            aria-describedby={describedBy(!!endError && ids.endError)}
            onChange={(event) => setValue('end', event.target.value, setOptions)}
          >
            <option value="">{ru.form.choose}</option>
            {endOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          {endError && (
            <p id={ids.endError} className={styles.error}>
              {endError}
            </p>
          )}
        </div>
      </div>

      <div className={styles.field}>
        <label htmlFor={ids.title}>{ru.form.title}</label>
        <input
          id={ids.title}
          className={styles.control}
          type="text"
          maxLength={TITLE_MAX_LENGTH}
          value={title}
          disabled={isPastDate}
          aria-invalid={titleError ? true : undefined}
          aria-describedby={describedBy(!!titleError && ids.titleError, ids.counter)}
          onChange={(event) => setValue('title', event.target.value, setOptions)}
        />
        <span id={ids.counter} className={styles.counter}>
          {ru.form.counter(title.length, TITLE_MAX_LENGTH)}
        </span>
        {titleError && (
          <p id={ids.titleError} className={styles.error}>
            {titleError}
          </p>
        )}
      </div>

      {rootError && <p className={styles.error}>{rootError}</p>}

      <button type="submit" className={styles.submit} disabled={!canSubmit}>
        {ru.form.submitCreate}
      </button>
    </form>
  );
}
