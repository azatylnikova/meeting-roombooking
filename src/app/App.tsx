import { formatLocalDate } from '../domain/time';
import { ru } from '../i18n/ru';
import { formatDayTitle } from '../shared/format';
import styles from './App.module.css';

export function App() {
  const today = formatLocalDate(new Date());

  return (
    <div className={styles.layout}>
      <header className={styles.header}>
        <h1 className={styles.title}>{ru.common.appTitle}</h1>
      </header>
      <main className={styles.main}>
        <section aria-labelledby="schedule-title">
          <h2 id="schedule-title" className={styles.sectionTitle}>
            {ru.grid.scheduleTitle(formatDayTitle(today))}
          </h2>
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
