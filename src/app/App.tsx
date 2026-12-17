import { useCallback, useEffect, useRef, useState } from 'react';
import { DevPanel } from '../dev-panel/DevPanel';
import { formatLocalDate } from '../domain/time';
import type { BookingFormHandle } from '../features/bookings/components/BookingForm/BookingForm';
import { BookingPanel } from '../features/bookings/components/BookingPanel/BookingPanel';
import { DateNavigator } from '../features/bookings/components/DateNavigator/DateNavigator';
import { ScheduleSection } from '../features/bookings/components/ScheduleSection/ScheduleSection';
import { useBookings } from '../features/bookings/queries';
import { ru } from '../i18n/ru';
import { useDateParam } from '../shared/hooks/useDateParam';
import { useNow } from '../shared/hooks/useNow';
import styles from './App.module.css';

const HIGHLIGHT_MS = 2000;

export function App() {
  const now = useNow();
  const today = formatLocalDate(now);
  const getToday = useCallback(() => formatLocalDate(now), [now]);
  const [date, setDate] = useDateParam(getToday);
  const bookingsQuery = useBookings(date);
  const formRef = useRef<BookingFormHandle>(null);
  // Selected booking id; opened in the panel in step 20.
  const [, setSelectedBookingId] = useState<string | null>(null);

  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [conflictId, setConflictId] = useState<string | null>(null);
  useEffect(() => {
    if (highlightedId === null) return;
    const timeoutId = setTimeout(() => setHighlightedId(null), HIGHLIGHT_MS);
    return () => clearTimeout(timeoutId);
  }, [highlightedId]);

  return (
    <div className={styles.layout}>
      <header className={styles.header}>
        <h1 className={styles.title}>{ru.common.appTitle}</h1>
        <DateNavigator date={date} today={today} onChange={setDate} />
      </header>
      <main className={styles.main}>
        <ScheduleSection
          date={date}
          today={today}
          now={now}
          bookings={bookingsQuery.data}
          highlightedId={highlightedId}
          conflictId={conflictId}
          isPending={bookingsQuery.isPending}
          isFetching={bookingsQuery.isFetching}
          error={bookingsQuery.error}
          onRetry={() => void bookingsQuery.refetch()}
          onSlotSelect={(start) => formRef.current?.selectStart(start)}
          onBookingSelect={setSelectedBookingId}
        />
      </main>
      <aside className={styles.aside} aria-labelledby="panel-title">
        <BookingPanel
          formRef={formRef}
          date={date}
          now={now}
          bookings={bookingsQuery.data}
          isSchedulePending={bookingsQuery.isPending}
          onSaved={setHighlightedId}
          onConflict={setConflictId}
        />
      </aside>
      <DevPanel />
    </div>
  );
}
