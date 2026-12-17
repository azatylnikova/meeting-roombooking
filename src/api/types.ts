import type { ValidationField, ValidationIssueCode } from '../domain/booking-rules';
import type { Booking } from '../domain/types';

export type ApiErrorCode = 'VALIDATION_ERROR' | 'CONFLICT' | 'NOT_FOUND' | 'PAST_TIME' | 'INTERNAL';

export type ApiErrorBody = {
  code: ApiErrorCode;
  /** Fallback text; the UI never shows it directly. */
  message: string;
  field?: ValidationField;
  /** Exact domain issue code. */
  reason?: ValidationIssueCode;
  /** Only for 409. */
  conflictWith?: Booking;
};

export type CreateBookingInput = Omit<Booking, 'id'>;
export type UpdateBookingInput = Partial<Pick<Booking, 'start' | 'end' | 'title'>>;
