export type ApiErrorCode = 'VALIDATION_ERROR' | 'CONFLICT' | 'NOT_FOUND' | 'PAST_TIME' | 'INTERNAL';

export type ApiErrorField = 'date' | 'start' | 'end' | 'title';

export type ApiErrorBody = {
  code: ApiErrorCode;
  /** Fallback text; the UI never shows it directly. */
  message: string;
  field?: ApiErrorField;
  /** Exact domain issue code; narrowed to ValidationIssueCode in step 11. */
  reason?: string;
};
