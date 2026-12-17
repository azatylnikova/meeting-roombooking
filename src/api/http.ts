import { ApiError } from './api-error';
import type { ApiErrorBody } from './types';

function isApiErrorBody(value: unknown): value is ApiErrorBody {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const { code, message } = value as Record<string, unknown>;
  return typeof code === 'string' && typeof message === 'string';
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError';
}

async function toApiError(response: Response): Promise<ApiError> {
  try {
    const body: unknown = await response.json();
    if (isApiErrorBody(body)) {
      return new ApiError(response.status, body.code, body);
    }
  } catch {
    // Body is not JSON.
  }
  return new ApiError(response.status, 'UNKNOWN');
}

/**
 * JSON request to the API. Throws ApiError for HTTP and network failures;
 * an AbortError is rethrown untouched so cancelled queries stay silent.
 */
export async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const url = new URL(path, import.meta.env.VITE_API_BASE_URL || window.location.origin);
  const headers = new Headers(init.headers);
  if (init.body !== undefined && init.body !== null && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  let response: Response;
  try {
    response = await fetch(url, { ...init, headers });
  } catch (error) {
    if (isAbortError(error)) {
      throw error;
    }
    if (error instanceof TypeError) {
      throw new ApiError(0, 'NETWORK_ERROR');
    }
    throw error;
  }

  if (!response.ok) {
    throw await toApiError(response);
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}
