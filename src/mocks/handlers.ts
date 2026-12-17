import { delay, http, HttpResponse } from 'msw';
import type { ApiErrorBody } from '../api/types';
import { normalizeTitle, validateBooking, type BookingDraft } from '../domain/booking-rules';
import { fromMinutes, isValidDate, toMinutes } from '../domain/time';
import type { Booking } from '../domain/types';
import { devControls, type DevControls } from './dev-controls';
import { issueToResponse, pickPrimaryIssue } from './issue-to-response';
import { bookingStore, type BookingStore } from './store';

const BOOKINGS_PATH = '/api/bookings';

export function errorResponse(status: number, body: ApiErrorBody) {
  return HttpResponse.json(body, { status });
}

function internalError() {
  return errorResponse(500, { code: 'INTERNAL', message: 'Internal server error' });
}

function invalidBody() {
  return errorResponse(400, { code: 'VALIDATION_ERROR', message: 'Malformed request body' });
}

function isOptionalString(value: unknown): value is string | undefined {
  return value === undefined || typeof value === 'string';
}

/** Validates the JSON shape of a create request; business rules are checked separately. */
function parseDraft(value: unknown): BookingDraft | null {
  if (typeof value !== 'object' || value === null) return null;
  const { date, start, end, title } = value as Record<string, unknown>;
  if (typeof date !== 'string' || typeof start !== 'string' || typeof end !== 'string') {
    return null;
  }
  if (!isOptionalString(title)) return null;
  return { date, start, end, title };
}

async function readJson(request: Request): Promise<{ ok: true; value: unknown } | { ok: false }> {
  try {
    return { ok: true, value: await request.json() };
  } catch {
    return { ok: false };
  }
}

const CONFLICT_TITLE = 'Занято другим пользователем';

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

        const issues = validateBooking(draft, {
          existing: isValidDate(draft.date) ? store.listByDate(draft.date) : [],
          now: new Date(),
        });
        const primary = pickPrimaryIssue(issues);
        if (primary) {
          const { status, body } = issueToResponse(primary);
          return errorResponse(status, body);
        }
        if (controls.consumeConflict()) {
          return simulateConflict(draft);
        }

        const created = store.insert({ ...draft, title: normalizeTitle(draft.title) });
        return HttpResponse.json(created, { status: 201 });
      } catch {
        return internalError();
      }
    }),
  ];
}

export const handlers = createHandlers(bookingStore, devControls);
