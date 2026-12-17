import type { Ref } from 'react';
import type { Booking } from '../../../../domain/types';
import { ru } from '../../../../i18n/ru';
import { BookingForm, type BookingFormHandle } from '../BookingForm/BookingForm';
import styles from './BookingPanel.module.css';

type BookingPanelProps = {
  formRef?: Ref<BookingFormHandle>;
  date: string;
  now: Date;
  bookings: Booking[];
};

export function BookingPanel({ formRef, date, now, bookings }: BookingPanelProps) {
  return (
    <div className={styles.panel}>
      <h2 id="panel-title" tabIndex={-1} className={styles.title}>
        {ru.panel.createTitle}
      </h2>
      <BookingForm ref={formRef} date={date} now={now} bookings={bookings} />
    </div>
  );
}
