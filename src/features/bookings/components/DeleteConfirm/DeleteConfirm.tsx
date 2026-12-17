import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { ru } from '../../../../i18n/ru';
import styles from './DeleteConfirm.module.css';

type DeleteConfirmProps = {
  start: string;
  end: string;
  isDeleting: boolean;
  onConfirm: () => void;
};

/**
 * "Delete" button that turns into an inline confirmation. Focus goes to "Cancel" on open
 * (the safe choice) and back to "Delete" when the question is dismissed.
 */
export function DeleteConfirm({ start, end, isDeleting, onConfirm }: DeleteConfirmProps) {
  const [isOpen, setIsOpen] = useState(false);
  const deleteRef = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const wasOpenRef = useRef(false);
  const questionId = useId();

  useEffect(() => {
    if (isOpen) {
      cancelRef.current?.focus();
    } else if (wasOpenRef.current) {
      deleteRef.current?.focus();
    }
    wasOpenRef.current = isOpen;
  }, [isOpen]);

  const close = () => {
    if (!isDeleting) setIsOpen(false);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
    }
  };

  if (!isOpen) {
    return (
      <button
        ref={deleteRef}
        type="button"
        className={`${styles.button} ${styles.danger}`}
        onClick={() => setIsOpen(true)}
      >
        {ru.deleteConfirm.delete}
      </button>
    );
  }

  return (
    <div className={styles.confirm} role="group" aria-labelledby={questionId}>
      <p id={questionId} className={styles.question}>
        {ru.deleteConfirm.question(start, end)}
      </p>
      <div className={styles.buttons}>
        <button
          type="button"
          className={`${styles.button} ${styles.danger}`}
          disabled={isDeleting}
          onClick={onConfirm}
          onKeyDown={handleKeyDown}
        >
          {isDeleting ? ru.deleteConfirm.deleting : ru.deleteConfirm.confirm}
        </button>
        <button
          ref={cancelRef}
          type="button"
          className={styles.button}
          disabled={isDeleting}
          onClick={close}
          onKeyDown={handleKeyDown}
        >
          {ru.deleteConfirm.cancel}
        </button>
      </div>
    </div>
  );
}
