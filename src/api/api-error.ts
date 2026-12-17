import type { ApiErrorBody, ApiErrorCode } from './types';

export type ApiErrorKind = ApiErrorCode | 'NETWORK_ERROR' | 'UNKNOWN';

export class ApiError extends Error {
  constructor(
    /** HTTP status; 0 means the request never reached the server. */
    readonly status: number,
    readonly code: ApiErrorKind,
    readonly body?: ApiErrorBody,
  ) {
    super(body?.message ?? code);
    this.name = 'ApiError';
    Object.setPrototypeOf(this, new.target.prototype);
  }

  get isConflict(): boolean {
    return this.status === 409;
  }

  get isNotFound(): boolean {
    return this.status === 404;
  }
}
