import { useId, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { flushSync } from 'react-dom';
import { TITLE_MAX_LENGTH, SLOT_STEP_MIN } from '../../../../domain/constants';
import { getEndOptions, getStartOptions } from '../../../../domain/slots';
import { fromMinutes, toMinutes } from '../../../../domain/time';
import type { Booking } from '../../../../domain/types';
import { ru } from '../../../../i18n/ru';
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
  bookings: Booking[];
};

/** Keeps `currentEnd` if still allowed, else start+30, else the first allowed end. */
function pickEnd(start: string, currentEnd: string, endOptions: string[]): string {
  if (endOptions.includes(currentEnd)) return currentEnd;
  const defaultEnd = fromMinutes(toMinutes(start) + SLOT_STEP_MIN);
  if (endOptions.includes(defaultEnd)) return defaultEnd;
  return endOptions[0] ?? '';
}

export function BookingForm({ ref, date, now, bookings }: BookingFormProps) {
  const ids = {
    start: useId(),
    end: useId(),
    title: useId(),
    counter: useId(),
  };
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [title, setTitle] = useState('');
  const endSelectRef = useRef<HTMLSelectElement>(null);

  const startOptions = withCurrentValue(getStartOptions(date, bookings, now), start);
  const endOptions = withCurrentValue(getEndOptions(start, date, bookings, now), end);

  const applyStart = (nextStart: string) => {
    setStart(nextStart);
    setEnd(pickEnd(nextStart, end, getEndOptions(nextStart, date, bookings, now)));
  };

  useImperativeHandle(ref, () => ({
    selectStart(nextStart) {
      // Render synchronously so the end select is enabled before it gets focus.
      flushSync(() => applyStart(nextStart));
      endSelectRef.current?.focus();
    },
  }));

  return (
    <form className={styles.form} noValidate onSubmit={(event) => event.preventDefault()}>
      <div className={styles.row}>
        <div className={styles.field}>
          <label htmlFor={ids.start}>{ru.form.start}</label>
          <select
            id={ids.start}
            className={styles.control}
            value={start}
            onChange={(event) => applyStart(event.target.value)}
          >
            <option value="">{ru.form.choose}</option>
            {startOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.field}>
          <label htmlFor={ids.end}>{ru.form.end}</label>
          <select
            id={ids.end}
            ref={endSelectRef}
            className={styles.control}
            value={end}
            disabled={start === ''}
            onChange={(event) => setEnd(event.target.value)}
          >
            <option value="">{ru.form.choose}</option>
            {endOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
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
          aria-describedby={ids.counter}
          onChange={(event) => setTitle(event.target.value)}
        />
        <span id={ids.counter} className={styles.counter}>
          {ru.form.counter(title.length, TITLE_MAX_LENGTH)}
        </span>
      </div>

      <button type="submit" className={styles.submit} disabled>
        {ru.form.submitCreate}
      </button>
    </form>
  );
}
