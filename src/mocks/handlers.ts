import { delay, http, HttpResponse } from 'msw';
import type { ApiErrorBody } from '../api/types';
import {
  isBookingLocked,
  normalizeTitle,
  validateBooking,
  type BookingDraft,
} from '../domain/booking-rules';
import { fromMinutes, isValidDate, toMinutes } from '../domain/time';
import type { Booking } from '../domain/types';
import { devControls, type DevControls } from './dev-controls';
import { issueToResponse, pickPrimaryIssue } from './issue-to-response';
import { bookingStore, type BookingStore } from './store';

const BOOKINGS_PATH = '/api/bookings';
const BOOKING_PATH = '/api/bookings/:id';
const CONFLICT_TITLE = 'Занято другим пользователем';

type Patch = { start?: string; end?: string; title?: string };

export function errorResponse(status: number, body: ApiErrorBody) {
  return HttpResponse.json(body, { status });
}

function internalError() {
  return errorResponse(500, { code: 'INTERNAL', message: 'Internal server error' });
}

function invalidBody() {
  return errorResponse(400, { code: 'VALIDATION_ERROR', message: 'Malformed request body' });
}

function notFound() {
  return errorResponse(404, { code: 'NOT_FOUND', message: 'Booking not found' });
}

function bookingLocked() {
  const { status, body } = issueToResponse({ code: 'BOOKING_LOCKED' });
  return errorResponse(status, body);
}

function isOptionalString(value: unknown): value is string | undefined {
  return value === undefined || typeof value === 'string';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Validates the JSON shape of a create request; business rules are checked separately. */
function parseDraft(value: unknown): BookingDraft | null {
  if (!isRecord(value)) return null;
  const { date, start, end, title } = value;
  if (typeof date !== 'string' || typeof start !== 'string' || typeof end !== 'string') {
    return null;
  }
  if (!isOptionalString(title)) return null;
  return { date, start, end, title };
}

/** Validates the JSON shape of an update request (date is handled by the caller). */
function parsePatch(value: Record<string, unknown>): Patch | null {
  const { start, end, title } = value;
  if (!isOptionalString(start) || !isOptionalString(end) || !isOptionalString(title)) {
    return null;
  }
  return { start, end, title };
}

async function readJson(request: Request): Promise<{ ok: true; value: unknown } | { ok: false }> {
  try {
    return { ok: true, value: await request.json() };
  } catch {
    return { ok: false };
  }
}

export function createHandlers(store: BookingStore, controls: DevControls) {
  /** Common prelude: artificial latency, then the one-shot failure switches. */
  async function simulateNetwork(): Promise<Response | undefined> {
    await delay(controls.getSnapshot().delayMs);
    if (controls.consumeFailNetwork()) return HttpResponse.error();
    if (controls.consumeFail500()) return internalError();
    return undefined;
  }

  /** Pretends another user just took the slot: stores their booking and answers 409. */
  function simulateConflict(draft: Pick<Booking, 'date' | 'start'>) {
    const conflictWith = store.insert({
      date: draft.date,
      start: draft.start,
      end: fromMinutes(toMinutes(draft.start) + 30),
      title: CONFLICT_TITLE,
    });
    const { status, body } = issueToResponse({ code: 'OVERLAP', field: 'start', conflictWith });
    return errorResponse(status, body);
  }

  /**
   * Shared by POST and PATCH: business rules, then the demo conflict switch.
   * Returns an error response, or undefined when the draft may be saved.
   */
  function rejectDraft(draft: BookingDraft, editingId?: string): Response | undefined {
    const issues = validateBooking(draft, {
      existing: isValidDate(draft.date) ? store.listByDate(draft.date) : [],
      now: new Date(),
      editingId,
    });
    const primary = pickPrimaryIssue(issues);
    if (primary) {
      const { status, body } = issueToResponse(primary);
      return errorResponse(status, body);
    }
    if (controls.consumeConflict()) {
      return simulateConflict(draft);
    }
    return undefined;
  }

  return [
    http.get(BOOKINGS_PATH, async ({ request }) => {
      const simulated = await simulateNetwork();
      if (simulated) return simulated;
      try {
        const date = new URL(request.url).searchParams.get('date');
        if (date === null || !isValidDate(date)) {
          return errorResponse(400, {
            code: 'VALIDATION_ERROR',
            field: 'date',
            reason: 'INVALID_DATE',
            message: 'Query parameter "date" must be a valid YYYY-MM-DD date',
          });
        }
        return HttpResponse.json(store.listByDate(date));
      } catch {
        return internalError();
      }
    }),

    http.post(BOOKINGS_PATH, async ({ request }) => {
      const simulated = await simulateNetwork();
      if (simulated) return simulated;
      try {
        const json = await readJson(request);
        const draft = json.ok ? parseDraft(json.value) : null;
        if (draft === null) {
          return invalidBody();
        }

        const rejection = rejectDraft(draft);
        if (rejection) return rejection;

        const created = store.insert({ ...draft, title: normalizeTitle(draft.title) });
        return HttpResponse.json(created, { status: 201 });
      } catch {
        return internalError();
      }
    }),

    http.patch<{ id: string }>(BOOKING_PATH, async ({ request, params }) => {
      const simulated = await simulateNetwork();
      if (simulated) return simulated;
      try {
        const current = store.getById(params.id);
        if (!current) return notFound();
        if (isBookingLocked(current, new Date())) return bookingLocked();

        const json = await readJson(request);
        if (!json.ok || !isRecord(json.value)) return invalidBody();
        if ('date' in json.value) {
          return errorResponse(400, {
            code: 'VALIDATION_ERROR',
            field: 'date',
            message: 'A booking cannot be moved to another date',
          });
        }
        const patch = parsePatch(json.value);
        if (patch === null) return invalidBody();

        const merged: BookingDraft = {
          date: current.date,
          start: patch.start ?? current.start,
          end: patch.end ?? current.end,
          title: patch.title ?? current.title,
        };
        const rejection = rejectDraft(merged, current.id);
        if (rejection) return rejection;

        const updated = store.update(current.id, {
          start: merged.start,
          end: merged.end,
          title: normalizeTitle(merged.title),
        });
        return updated ? HttpResponse.json(updated) : notFound();
      } catch {
        return internalError();
      }
    }),

    http.delete<{ id: string }>(BOOKING_PATH, async ({ params }) => {
      const simulated = await simulateNetwork();
      if (simulated) return simulated;
      try {
        const current = store.getById(params.id);
        if (!current) return notFound();
        if (isBookingLocked(current, new Date())) return bookingLocked();
        return store.remove(current.id) ? new HttpResponse(null, { status: 204 }) : notFound();
      } catch {
        return internalError();
      }
    }),
  ];
}

export const handlers = createHandlers(bookingStore, devControls);
