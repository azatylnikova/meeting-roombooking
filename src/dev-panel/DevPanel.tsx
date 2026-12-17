import { useQueryClient } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';
import { bookingKeys } from '../features/bookings/queries';
import { ru } from '../i18n/ru';
import { DELAY_OPTIONS, devControls, type DelayMs } from '../mocks/dev-controls';
import { bookingStore } from '../mocks/store';
import styles from './DevPanel.module.css';

/** Demo switches for the mock API. The only UI component allowed to import mocks. */
export function DevPanel() {
  const state = useSyncExternalStore(devControls.subscribe, devControls.getSnapshot);
  const queryClient = useQueryClient();
  const activeFlags = [state.failNext500, state.failNextNetwork, state.conflictNext].filter(
    Boolean,
  ).length;

  const flags = [
    { key: 'failNext500', label: ru.devPanel.fail500, set: devControls.setFailNext500 },
    { key: 'failNextNetwork', label: ru.devPanel.failNetwork, set: devControls.setFailNextNetwork },
    { key: 'conflictNext', label: ru.devPanel.conflictNext, set: devControls.setConflictNext },
  ] as const;

  const resetData = () => {
    bookingStore.reset();
    void queryClient.invalidateQueries({ queryKey: bookingKeys.all });
  };

  return (
    <details className={styles.panel}>
      <summary className={styles.summary}>
        {ru.devPanel.title}
        {activeFlags > 0 && (
          <span className={styles.badge} aria-label={ru.devPanel.activeFlags(activeFlags)}>
            {activeFlags}
          </span>
        )}
      </summary>
      <div className={styles.body}>
        <label className={styles.field}>
          {ru.devPanel.delay}
          <select
            className={styles.select}
            value={state.delayMs}
            onChange={(event) => devControls.setDelay(Number(event.target.value) as DelayMs)}
          >
            {DELAY_OPTIONS.map((ms) => (
              <option key={ms} value={ms}>
                {ru.devPanel.delayOption(ms)}
              </option>
            ))}
          </select>
        </label>
        {flags.map((flag) => (
          <label key={flag.key} className={styles.checkbox}>
            <input
              type="checkbox"
              checked={state[flag.key]}
              onChange={(event) => flag.set(event.target.checked)}
            />
            {flag.label}
          </label>
        ))}
        <button type="button" className={styles.button} onClick={resetData}>
          {ru.devPanel.resetData}
        </button>
      </div>
    </details>
  );
}
