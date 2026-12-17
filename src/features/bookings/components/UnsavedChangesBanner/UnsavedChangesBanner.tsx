import { ru } from '../../../../i18n/ru';
import styles from './UnsavedChangesBanner.module.css';

type UnsavedChangesBannerProps = {
  onGo: () => void;
  onStay: () => void;
};

/** Asks whether to drop unsaved edits before switching to another date. */
export function UnsavedChangesBanner({ onGo, onStay }: UnsavedChangesBannerProps) {
  return (
    <div role="alert" className={styles.banner}>
      <p>{ru.unsaved.message}</p>
      <div className={styles.buttons}>
        <button type="button" className={styles.button} onClick={onGo}>
          {ru.unsaved.go}
        </button>
        <button type="button" className={styles.button} onClick={onStay}>
          {ru.unsaved.stay}
        </button>
      </div>
    </div>
  );
}
