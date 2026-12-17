import type { Booking } from '../domain/types';
import { issueToResponse, pickPrimaryIssue } from './issue-to-response';

const other: Booking = { id: 'x', date: '2026-12-18', start: '10:00', end: '11:00' };

describe('issueToResponse', () => {
  it.each([
    ['INVALID_DATE', 'date'],
    ['INVALID_TIME', 'start'],
    ['NOT_ALIGNED', 'start'],
    ['OUTSIDE_WORKING_HOURS', 'end'],
    ['START_NOT_BEFORE_END', 'end'],
    ['TOO_SHORT', 'end'],
    ['TOO_LONG', 'end'],
    ['TITLE_TOO_LONG', 'title'],
  ] as const)('%s → 400 VALIDATION_ERROR', (code, field) => {
    const { status, body } = issueToResponse({ code, field });
    expect(status).toBe(400);
    expect(body).toMatchObject({ code: 'VALIDATION_ERROR', reason: code, field });
    expect(typeof body.message).toBe('string');
  });

  it.each([
    ['PAST_DATE', 'date'],
    ['PAST_TIME', 'start'],
    ['BOOKING_LOCKED', undefined],
  ] as const)('%s → 400 PAST_TIME', (code, field) => {
    const { status, body } = issueToResponse({ code, field });
    expect(status).toBe(400);
    expect(body).toMatchObject({ code: 'PAST_TIME', reason: code });
    expect(body.field).toBe(field);
  });

  it('OVERLAP → 409 CONFLICT with conflictWith', () => {
    const { status, body } = issueToResponse({
      code: 'OVERLAP',
      field: 'start',
      conflictWith: other,
    });
    expect(status).toBe(409);
    expect(body).toMatchObject({
      code: 'CONFLICT',
      reason: 'OVERLAP',
      field: 'start',
      conflictWith: other,
    });
  });
});

describe('pickPrimaryIssue', () => {
  it('prefers format, then past, then rules, then overlap', () => {
    expect(
      pickPrimaryIssue([
        { code: 'OVERLAP', field: 'start', conflictWith: other },
        { code: 'TOO_LONG', field: 'end' },
        { code: 'PAST_TIME', field: 'start' },
        { code: 'INVALID_TIME', field: 'end' },
      ])?.code,
    ).toBe('INVALID_TIME');

    expect(
      pickPrimaryIssue([
        { code: 'OVERLAP', field: 'start', conflictWith: other },
        { code: 'TITLE_TOO_LONG', field: 'title' },
        { code: 'PAST_DATE', field: 'date' },
      ])?.code,
    ).toBe('PAST_DATE');

    expect(
      pickPrimaryIssue([
        { code: 'OVERLAP', field: 'start', conflictWith: other },
        { code: 'TITLE_TOO_LONG', field: 'title' },
      ])?.code,
    ).toBe('TITLE_TOO_LONG');
  });

  it('returns undefined for no issues', () => {
    expect(pickPrimaryIssue([])).toBeUndefined();
  });
});
