import type { Ref } from 'react';
import type { Booking } from '../../../../domain/types';
import { ru } from '../../../../i18n/ru';
import { BookingForm, type BookingFormHandle } from '../BookingForm/BookingForm';
import styles from './BookingPanel.module.css';

type BookingPanelProps = {
  formRef?: Ref<BookingFormHandle>;
  date: string;
  now: Date;
  /** Bookings of the date; undefined while the schedule is loading or failed. */
  bookings: Booking[] | undefined;
  isSchedulePending: boolean;
};

export function BookingPanel({
  formRef,
  date,
  now,
  bookings,
  isSchedulePending,
}: BookingPanelProps) {
  return (
    <div className={styles.panel}>
      <h2 id="panel-title" tabIndex={-1} className={styles.title}>
        {ru.panel.createTitle}
      </h2>
      <BookingForm
        ref={formRef}
        date={date}
        now={now}
        bookings={bookings}
        isSchedulePending={isSchedulePending}
      />
    </div>
  );
}
