import { ru } from '../i18n/ru';
import styles from './App.module.css';

export function App() {
  return (
    <div className={styles.layout}>
      <header className={styles.header}>
        <h1 className={styles.title}>{ru.common.appTitle}</h1>
      </header>
      <main className={styles.main} />
      <aside className={styles.aside} aria-labelledby="panel-title">
        <h2 id="panel-title" className={styles.panelTitle}>
          {ru.panel.createTitle}
        </h2>
      </aside>
    </div>
  );
}
