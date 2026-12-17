import { useCallback, useState } from 'react';
import { formatLocalDate } from '../domain/time';
import { DateNavigator } from '../features/bookings/components/DateNavigator/DateNavigator';
import { ScheduleSection } from '../features/bookings/components/ScheduleSection/ScheduleSection';
import { useBookings } from '../features/bookings/queries';
import { ru } from '../i18n/ru';
import { useDateParam } from '../shared/hooks/useDateParam';
import { useNow } from '../shared/hooks/useNow';
import styles from './App.module.css';

export function App() {
  const now = useNow();
  const today = formatLocalDate(now);
  const getToday = useCallback(() => formatLocalDate(now), [now]);
  const [date, setDate] = useDateParam(getToday);
  const bookingsQuery = useBookings(date);
  // Selected slot start; passed to the booking form in step 14.
  const [, setSelectedStart] = useState<string | null>(null);
  // Selected booking id; opened in the panel in step 20.
  const [, setSelectedBookingId] = useState<string | null>(null);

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
          isPending={bookingsQuery.isPending}
          isFetching={bookingsQuery.isFetching}
          error={bookingsQuery.error}
          onRetry={() => void bookingsQuery.refetch()}
          onSlotSelect={setSelectedStart}
          onBookingSelect={setSelectedBookingId}
        />
      </main>
      <aside className={styles.aside} aria-labelledby="panel-title">
        <h2 id="panel-title" className={styles.sectionTitle}>
          {ru.panel.createTitle}
        </h2>
      </aside>
    </div>
  );
}
