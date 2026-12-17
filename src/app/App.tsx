import { useCallback, useState } from 'react';
import { formatLocalDate } from '../domain/time';
import { DateNavigator } from '../features/bookings/components/DateNavigator/DateNavigator';
import { DayGrid } from '../features/bookings/components/DayGrid/DayGrid';
import { useBookings } from '../features/bookings/queries';
import { ru } from '../i18n/ru';
import { formatDayTitle } from '../shared/format';
import { useDateParam } from '../shared/hooks/useDateParam';
import { useNow } from '../shared/hooks/useNow';
import styles from './App.module.css';

const NO_BOOKINGS: never[] = [];

export function App() {
  const now = useNow();
  const today = formatLocalDate(now);
  const getToday = useCallback(() => formatLocalDate(now), [now]);
  const [date, setDate] = useDateParam(getToday);
  const { data: bookings = NO_BOOKINGS } = useBookings(date);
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
        <section aria-labelledby="schedule-title" className={styles.schedule}>
          <h2 id="schedule-title" className={styles.sectionTitle}>
            {ru.grid.scheduleTitle(formatDayTitle(date))}
          </h2>
          <DayGrid
            date={date}
            now={now}
            bookings={bookings}
            onSlotSelect={setSelectedStart}
            onBookingSelect={setSelectedBookingId}
          />
        </section>
      </main>
      <aside className={styles.aside} aria-labelledby="panel-title">
        <h2 id="panel-title" className={styles.sectionTitle}>
          {ru.panel.createTitle}
        </h2>
      </aside>
    </div>
  );
}
