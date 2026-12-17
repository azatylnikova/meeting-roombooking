import { useCallback, useEffect, useRef, useState } from 'react';
import { DevPanel } from '../dev-panel/DevPanel';
import { isBookingLocked } from '../domain/booking-rules';
import { formatLocalDate } from '../domain/time';
import type { BookingFormHandle } from '../features/bookings/components/BookingForm/BookingForm';
import {
  BookingPanel,
  type PanelMode,
} from '../features/bookings/components/BookingPanel/BookingPanel';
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

  const [panelMode, setPanelMode] = useState<PanelMode>({ mode: 'create' });
  // A slot picked while the panel shows no form; applied once the create form mounts.
  const pendingStartRef = useRef<string | null>(null);
  useEffect(() => {
    const pendingStart = pendingStartRef.current;
    if (pendingStart !== null && formRef.current) {
      pendingStartRef.current = null;
      formRef.current.selectStart(pendingStart);
    }
  }, [panelMode]);

  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [conflictId, setConflictId] = useState<string | null>(null);
  useEffect(() => {
    if (highlightedId === null) return;
    const timeoutId = setTimeout(() => setHighlightedId(null), HIGHLIGHT_MS);
    return () => clearTimeout(timeoutId);
  }, [highlightedId]);

  const handleSlotSelect = (start: string) => {
    if (panelMode.mode === 'view') {
      pendingStartRef.current = start;
      setPanelMode({ mode: 'create' });
      return;
    }
    formRef.current?.selectStart(start);
  };

  const handleBookingSelect = (id: string) => {
    const booking = bookingsQuery.data?.find((b) => b.id === id);
    if (!booking) return;
    setPanelMode({ mode: isBookingLocked(booking, now) ? 'view' : 'edit', booking });
  };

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
          editingId={panelMode.mode === 'edit' ? panelMode.booking.id : null}
          highlightedId={highlightedId}
          conflictId={conflictId}
          isPending={bookingsQuery.isPending}
          isFetching={bookingsQuery.isFetching}
          error={bookingsQuery.error}
          onRetry={() => void bookingsQuery.refetch()}
          onSlotSelect={handleSlotSelect}
          onBookingSelect={handleBookingSelect}
        />
      </main>
      <aside className={styles.aside} aria-labelledby="panel-title">
        <BookingPanel
          formRef={formRef}
          mode={panelMode}
          onModeChange={setPanelMode}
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
