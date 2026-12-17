import { useId, type ChangeEvent } from 'react';
import { addDays, isValidDate } from '../../../../domain/time';
import { ru } from '../../../../i18n/ru';
import styles from './DateNavigator.module.css';

type DateNavigatorProps = {
  date: string;
  today: string;
  onChange: (date: string) => void;
};

export function DateNavigator({ date, today, onChange }: DateNavigatorProps) {
  const inputId = useId();

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const { value } = event.target;
    if (isValidDate(value)) {
      onChange(value);
    }
  };

  return (
    <nav className={styles.nav} aria-label={ru.dateNav.label}>
      <button
        type="button"
        className={styles.button}
        aria-label={ru.dateNav.prev}
        onClick={() => onChange(addDays(date, -1))}
      >
        <span aria-hidden="true">{ru.dateNav.prevIcon}</span>
      </button>
      <div className={styles.field}>
        <label htmlFor={inputId} className={styles.label}>
          {ru.dateNav.date}
        </label>
        <input
          id={inputId}
          type="date"
          className={styles.input}
          value={date}
          onChange={handleInputChange}
        />
      </div>
      <button
        type="button"
        className={styles.button}
        disabled={date === today}
        onClick={() => onChange(today)}
      >
        {ru.dateNav.today}
      </button>
      <button
        type="button"
        className={styles.button}
        aria-label={ru.dateNav.next}
        onClick={() => onChange(addDays(date, 1))}
      >
        <span aria-hidden="true">{ru.dateNav.nextIcon}</span>
      </button>
    </nav>
  );
}
