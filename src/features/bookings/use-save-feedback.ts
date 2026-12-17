import { useEffect, useState } from 'react';
import { ApiError } from '../../api/api-error';
import { getErrorMessage } from './error-messages';
import type { BookingFormValues } from './form/booking-resolver';

const STATUS_TIMEOUT_MS = 4000;

export type SaveErrorKind = 'conflict' | 'notFound' | 'locked' | 'other';

export function classifySaveError(error: unknown): SaveErrorKind {
  if (!(error instanceof ApiError)) return 'other';
  if (error.isConflict) return 'conflict';
  if (error.isNotFound) return 'notFound';
  if (error.code === 'PAST_TIME' && error.body?.reason === 'BOOKING_LOCKED') return 'locked';
  return 'other';
}

type Alert = { message: string; kind: SaveErrorKind };

/**
 * Feedback shared by every save action of the panel: a polite status that hides
 * after 4 s, and an alert for the last failure. A conflict also marks the clashing
 * booking (via onConflict) until the user changes the time.
 */
export function useSaveFeedback(onConflict?: (id: string | null) => void) {
  const [status, setStatus] = useState<string | null>(null);
  const [alert, setAlert] = useState<Alert | null>(null);

  useEffect(() => {
    if (status === null) return;
    const timeoutId = setTimeout(() => setStatus(null), STATUS_TIMEOUT_MS);
    return () => clearTimeout(timeoutId);
  }, [status]);

  /** Call before a new attempt: clears the previous outcome. */
  const startAttempt = () => {
    setStatus(null);
    setAlert(null);
    onConflict?.(null);
  };

  /** Shows the alert for a failed save and tells the caller what kind of failure it was. */
  const fail = (error: unknown, messages: Partial<Record<SaveErrorKind, string>> = {}) => {
    const kind = classifySaveError(error);
    setAlert({ kind, message: messages[kind] ?? getErrorMessage(error) });
    if (kind === 'conflict' && error instanceof ApiError) {
      onConflict?.(error.body?.conflictWith?.id ?? null);
    }
    return kind;
  };

  /** Any edit hides the alert, except that a conflict stays until start or end changes. */
  const onFieldChange = (field: keyof BookingFormValues) => {
    if (alert === null) return;
    if (alert.kind === 'conflict' && field === 'title') return;
    setAlert(null);
    if (alert.kind === 'conflict') onConflict?.(null);
  };

  return { status, showStatus: setStatus, alert, startAttempt, fail, onFieldChange };
}
