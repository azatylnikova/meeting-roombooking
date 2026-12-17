import { compareDates } from '../../../../domain/time';
import type { Booking } from '../../../../domain/types';
import { ru } from '../../../../i18n/ru';
import { formatDayTitle } from '../../../../shared/format';
import { getErrorMessage } from '../../error-messages';
import { DayGrid } from '../DayGrid/DayGrid';
import { SLOTS_PER_DAY } from '../../../../domain/constants';
import styles from './ScheduleSection.module.css';

type ScheduleSectionProps = {
  date: string;
  today: string;
  now: Date;
  bookings: Booking[] | undefined;
  editingId?: string | null;
  highlightedId?: string | null;
  conflictId?: string | null;
  isPending: boolean;
  isFetching: boolean;
  error: unknown;
  onRetry: () => void;
  onSlotSelect: (start: string) => void;
  onBookingSelect: (id: string) => void;
};

const SKELETON_ROWS = Array.from({ length: SLOTS_PER_DAY }, (_, i) => i);

export function ScheduleSection({
  date,
  today,
  now,
  bookings,
  editingId,
  highlightedId,
  conflictId,
  isPending,
  isFetching,
  error,
  onRetry,
  onSlotSelect,
  onBookingSelect,
}: ScheduleSectionProps) {
  const isRefreshing = isFetching && !isPending;

  const renderBody = () => {
    if (error) {
      return (
        <div role="alert" className={styles.error}>
          <p>{getErrorMessage(error)}</p>
          <button type="button" className={styles.retry} onClick={onRetry}>
            {ru.common.retry}
          </button>
        </div>
      );
    }

    if (isPending || bookings === undefined) {
      return (
        <div className={styles.skeleton} aria-busy="true">
          <span className="visually-hidden">{ru.grid.loading}</span>
          {SKELETON_ROWS.map((row) => (
            <div key={row} className={styles.skeletonRow} aria-hidden="true" />
          ))}
        </div>
      );
    }

    return (
      <>
        {bookings.length === 0 && (
          <p className={styles.note}>
            {compareDates(date, today) < 0 ? ru.grid.emptyPast : ru.grid.empty}
          </p>
        )}
        <DayGrid
          date={date}
          now={now}
          bookings={bookings}
          editingId={editingId}
          highlightedId={highlightedId}
          conflictId={conflictId}
          onSlotSelect={onSlotSelect}
          onBookingSelect={onBookingSelect}
        />
      </>
    );
  };

  return (
    <section aria-labelledby="schedule-title" className={styles.section}>
      <div className={styles.heading}>
        <h2 id="schedule-title" className={styles.title}>
          {ru.grid.scheduleTitle(formatDayTitle(date))}
        </h2>
        <span role="status" className={styles.refreshing}>
          {isRefreshing ? ru.grid.refreshing : null}
        </span>
      </div>
      {renderBody()}
    </section>
  );
}
