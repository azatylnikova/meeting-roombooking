import { ApiError } from '../../api/api-error';
import { ru } from '../../i18n/ru';

/** User-facing text for any error; never shows the server's raw message. */
export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    const conflictWith = error.body?.conflictWith;
    if (error.isConflict && conflictWith) {
      return ru.errors.conflict(conflictWith);
    }
    return ru.errors[error.code];
  }
  return ru.errors.UNKNOWN;
}
