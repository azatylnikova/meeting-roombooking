import { Fragment } from 'react';
import { buildDaySlots } from '../../../../domain/slots';
import { ru } from '../../../../i18n/ru';
import { getGridRow } from './grid-position';
import styles from './DayGrid.module.css';

type DayGridProps = {
  date: string;
  now: Date;
  onSlotSelect: (start: string) => void;
};

export function DayGrid({ date, now, onSlotSelect }: DayGridProps) {
  const slots = buildDaySlots(date, now);

  return (
    <div className={styles.grid}>
      {slots.map((slot) => {
        const gridRow = getGridRow(slot.start, slot.end);
        return (
          <Fragment key={slot.start}>
            <span className={styles.time} style={{ gridRow }} aria-hidden="true">
              {slot.start}
            </span>
            {slot.status === 'free' ? (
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
    </div>
  );
}
