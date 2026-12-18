import {
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
  type Ref,
} from 'react';
import { SLOT_STEP_MIN, TITLE_MAX_LENGTH } from '../../../../domain/constants';
import { validateBooking } from '../../../../domain/booking-rules';
import { getEndOptions, getStartOptions } from '../../../../domain/slots';
import { compareDates, formatLocalDate, fromMinutes, toMinutes } from '../../../../domain/time';
import type { Booking } from '../../../../domain/types';
import { ru } from '../../../../i18n/ru';
import type { BookingFormValues } from '../../form/booking-resolver';
import { EMPTY_BOOKING_FORM, useBookingForm } from '../../form/use-booking-form';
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
  /** Saves the values; resolves to true on success, after which the form is cleared. */
  onSubmit?: (values: BookingFormValues) => Promise<boolean>;
  isSubmitting?: boolean;
  /** Called on any user change of a field, with the field's name. */
  onValuesChange?: (field: keyof BookingFormValues) => void;
  /** Id of the booking being edited: it neither blocks options nor conflicts (R9). */
  editingId?: string;
  /** Initial values; the form is remounted (via key) to load other values. */
  defaultValues?: BookingFormValues;
  submitLabel?: string;
  /** Extra buttons rendered next to submit (e.g. cancel). */
  actions?: ReactNode;
  /** Reports whether the values differ from the defaults. */
  onDirtyChange?: (isDirty: boolean) => void;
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
  onSubmit,
  isSubmitting = false,
  onValuesChange,
  editingId,
  defaultValues,
  submitLabel = ru.form.submitCreate,
  actions,
  onDirtyChange,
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

  const { watch, setValue, getValues, formState, handleSubmit, reset } = useBookingForm(
    { date, existing, now, editingId },
    defaultValues,
  );
  const { errors, touchedFields, isSubmitted, isValid, isDirty } = formState;

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  // SPEC §9.5: when the date changes, the title is kept; start and end are kept only if
  // they are still bookable on the new date. Checked once the new date's bookings arrive.
  const checkedDateRef = useRef(date);
  useEffect(() => {
    if (bookings === undefined || checkedDateRef.current === date) return;
    checkedDateRef.current = date;
    const values = getValues();
    if (values.start === '' && values.end === '') return;
    const timeIssues = validateBooking(
      { date, ...values },
      { existing: bookings, now, editingId },
    ).filter((issue) => issue.field !== 'title');
    if (timeIssues.length > 0) {
      // reset (not setValue) so the cleared fields are untouched and show no errors.
      reset({ ...values, start: '', end: '' }, { keepDefaultValues: true });
    }
  }, [date, bookings, now, editingId, getValues, reset]);
  const { start, end, title } = watch();

  const endSelectRef = useRef<HTMLSelectElement>(null);
  const [focusEndRequest, setFocusEndRequest] = useState(0);
  useEffect(() => {
    // Runs after the render that enabled the end select.
    if (focusEndRequest > 0) endSelectRef.current?.focus();
  }, [focusEndRequest]);

  const startOptions = withCurrentValue(getStartOptions(date, existing, now, editingId), start);
  const endOptions = withCurrentValue(getEndOptions(start, date, existing, now, editingId), end);

  const setField = (field: keyof BookingFormValues, value: string) => {
    setValue(field, value, setOptions);
    onValuesChange?.(field);
  };

  const applyStart = (nextStart: string) => {
    onValuesChange?.('start');
    setValue('start', nextStart, setOptions);
    setValue(
      'end',
      pickEnd(nextStart, end, getEndOptions(nextStart, date, existing, now, editingId)),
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
  const canSubmit = isValid && !isScheduleMissing && !isPastDate && !isSubmitting;
  // Fields stay visible but read-only while saving. Disabling the selects is safe:
  // the values live in react-hook-form state, not in the DOM, so nothing is lost.
  const isLocked = isPastDate || isSubmitting;

  // `isSubmitting` arrives from the parent only after a re-render, so a fast double click
  // or Enter would slip through. The ref blocks a second submit synchronously.
  const submitInFlightRef = useRef(false);
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitInFlightRef.current) return;
    submitInFlightRef.current = true;
    try {
      await handleSubmit(async (values) => {
        if (onSubmit && (await onSubmit(values))) {
          reset(EMPTY_BOOKING_FORM);
        }
      })(event);
    } finally {
      submitInFlightRef.current = false;
    }
  };

  const describedBy = (...idList: (string | false)[]) =>
    idList.filter(Boolean).join(' ') || undefined;

  return (
    <form
      className={styles.form}
      noValidate
      aria-busy={isSubmitting || undefined}
      onSubmit={(event) => void submit(event)}
    >
      {isPastDate && <p className={styles.note}>{ru.form.pastDate}</p>}
      {!isPastDate && isSchedulePending && <p className={styles.note}>{ru.form.waitForSchedule}</p>}

      <div className={styles.row}>
        <div className={styles.field}>
          <label htmlFor={ids.start}>{ru.form.start}</label>
          <select
            id={ids.start}
            className={styles.control}
            value={start}
            disabled={isLocked}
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
            disabled={isLocked || start === ''}
            aria-invalid={endError ? true : undefined}
            aria-describedby={describedBy(!!endError && ids.endError)}
            onChange={(event) => setField('end', event.target.value)}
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
          readOnly={isSubmitting}
          aria-invalid={titleError ? true : undefined}
          aria-describedby={describedBy(!!titleError && ids.titleError, ids.counter)}
          onChange={(event) => setField('title', event.target.value)}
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

      <div className={styles.actions}>
        <button type="submit" className={styles.submit} disabled={!canSubmit}>
          {isSubmitting ? ru.form.saving : submitLabel}
        </button>
        {actions}
      </div>
    </form>
  );
}
