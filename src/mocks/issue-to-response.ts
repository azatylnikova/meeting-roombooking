import type { ApiErrorBody } from '../api/types';
import type { ValidationIssue, ValidationIssueCode } from '../domain/booking-rules';

/** SPEC §3 priority: format → past → R1–R5, R10 → overlap. Lower wins. */
const PRIORITY: Record<ValidationIssueCode, number> = {
  INVALID_DATE: 0,
  INVALID_TIME: 0,
  PAST_DATE: 1,
  PAST_TIME: 1,
  BOOKING_LOCKED: 1,
  NOT_ALIGNED: 2,
  OUTSIDE_WORKING_HOURS: 2,
  START_NOT_BEFORE_END: 2,
  TOO_SHORT: 2,
  TOO_LONG: 2,
  TITLE_TOO_LONG: 2,
  OVERLAP: 3,
};

const PAST_CODES: ReadonlySet<ValidationIssueCode> = new Set([
  'PAST_DATE',
  'PAST_TIME',
  'BOOKING_LOCKED',
]);

/** The issue the server reports when several rules are broken. */
export function pickPrimaryIssue(issues: ValidationIssue[]): ValidationIssue | undefined {
  let primary: ValidationIssue | undefined;
  for (const issue of issues) {
    if (primary === undefined || PRIORITY[issue.code] < PRIORITY[primary.code]) {
      primary = issue;
    }
  }
  return primary;
}

export function issueToResponse(issue: ValidationIssue): { status: number; body: ApiErrorBody } {
  const details = { reason: issue.code, field: issue.field };

  if (issue.code === 'OVERLAP') {
    return {
      status: 409,
      body: {
        code: 'CONFLICT',
        message: 'The time overlaps another booking',
        ...details,
        conflictWith: issue.conflictWith,
      },
    };
  }
  if (PAST_CODES.has(issue.code)) {
    return {
      status: 400,
      body: { code: 'PAST_TIME', message: 'The time is in the past', ...details },
    };
  }
  return {
    status: 400,
    body: { code: 'VALIDATION_ERROR', message: `Validation failed: ${issue.code}`, ...details },
  };
}
