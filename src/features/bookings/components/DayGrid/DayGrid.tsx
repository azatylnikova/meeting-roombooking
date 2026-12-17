import { Fragment } from 'react';
import { getBookingTimeState } from '../../../../domain/booking-rules';
import { buildDaySlots } from '../../../../domain/slots';
import { toMinutes } from '../../../../domain/time';
import type { Booking } from '../../../../domain/types';
import { ru } from '../../../../i18n/ru';
import { getGridRow } from './grid-position';
import styles from './DayGrid.module.css';

type DayGridProps = {
  date: string;
  now: Date;
  bookings: Booking[];
  /** Booking currently open in the panel for editing. */
  editingId?: string | null;
  /** Booking to flash after a successful save. */
  highlightedId?: string | null;
  /** Booking that caused the last 409. */
  conflictId?: string | null;
  onSlotSelect: (start: string) => void;
  onBookingSelect: (id: string) => void;
};

function isCoveredByBooking(slotStart: string, bookings: Booking[]): boolean {
  const slotMin = toMinutes(slotStart);
  return bookings.some((b) => toMinutes(b.start) <= slotMin && slotMin < toMinutes(b.end));
}

export function DayGrid({
  date,
  now,
  bookings,
  editingId,
  highlightedId,
  conflictId,
  onSlotSelect,
  onBookingSelect,
}: DayGridProps) {
  const slots = buildDaySlots(date, now);

  return (
    <div className={styles.grid}>
      {slots.map((slot) => {
        const gridRow = getGridRow(slot.start, slot.end);
        const covered = isCoveredByBooking(slot.start, bookings);
        return (
          <Fragment key={slot.start}>
            <span className={styles.time} style={{ gridRow }} aria-hidden="true">
              {slot.start}
            </span>
            {covered ? null : slot.status === 'free' ? (
              <button
                type="button"
                className={styles.free}
                style={{ gridRow }}
                aria-label={ru.grid.freeSlotLabel(slot.start, slot.end)}
                onClick={() => onSlotSelect(slot.start)}
              >
                {ru.grid.free}
              </button>
            ) : (
              <div className={styles.past} style={{ gridRow }}>
                {ru.grid.past}
              </div>
            )}
          </Fragment>
        );
      })}

      {bookings.map((booking) => {
        const state = getBookingTimeState(booking, now);
        const locked = state !== 'upcoming';
        const isConflict = booking.id === conflictId;
        const label = ru.grid.bookingLabel(booking.start, booking.end, booking.title, state);
        const className = [
          styles.booking,
          locked && styles.locked,
          booking.id === editingId && styles.editing,
          booking.id === highlightedId && styles.highlight,
          isConflict && styles.conflict,
        ]
          .filter(Boolean)
          .join(' ');
        return (
          <button
            key={booking.id}
            type="button"
            className={className}
            style={{ gridRow: getGridRow(booking.start, booking.end) }}
            title={booking.title}
            aria-label={isConflict ? `${label}. ${ru.grid.conflict}` : label}
            onClick={() => onBookingSelect(booking.id)}
          >
            <span className={styles.bookingTime}>
              {ru.grid.timeRange(booking.start, booking.end)}
            </span>
            <span className={styles.bookingTitle}>{booking.title ?? ru.grid.untitled}</span>
            {isConflict && <span className={styles.conflictMark}>{ru.grid.conflict}</span>}
            {locked && (
              <span className={styles.bookingState}>
                {state === 'ongoing' ? ru.grid.ongoing : ru.grid.past}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
