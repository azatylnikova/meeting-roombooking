import type { FieldError, FieldErrors, Resolver } from 'react-hook-form';
import { validateBooking, type ValidationIssue } from '../../../domain/booking-rules';
import type { Booking } from '../../../domain/types';
import { ru } from '../../../i18n/ru';

export type BookingFormValues = {
  start: string;
  end: string;
  title: string;
};

export type BookingFormContext = {
  date: string;
  existing: Booking[];
  now: Date;
  editingId?: string;
};

type FormField = keyof BookingFormValues;

export function getValidationMessage(issue: ValidationIssue): string {
  if (issue.code === 'OVERLAP') {
    return ru.validation.OVERLAP(issue.conflictWith);
  }
  return ru.validation[issue.code];
}

/** RHF resolver on top of the domain rules: first issue per field, field-less issues go to root. */
export const bookingResolver: Resolver<BookingFormValues, BookingFormContext> = (
  values,
  context,
) => {
  if (!context) {
    throw new Error('bookingResolver requires a BookingFormContext');
  }
  const issues = validateBooking(
    { date: context.date, start: values.start, end: values.end, title: values.title },
    { existing: context.existing, now: context.now, editingId: context.editingId },
  );
  if (issues.length === 0) {
    return { values, errors: {} };
  }

  const errors: FieldErrors<BookingFormValues> = {};
  for (const issue of issues) {
    const error: FieldError = { type: issue.code, message: getValidationMessage(issue) };
    const field = issue.field;
    if (field === 'start' || field === 'end' || field === 'title') {
      errors[field as FormField] ??= error;
    } else {
      errors.root ??= error;
    }
  }
  return { values: {}, errors };
};
