import type { ResolverOptions } from 'react-hook-form';
import type { Booking } from '../../../domain/types';
import {
  bookingResolver,
  type BookingFormContext,
  type BookingFormValues,
} from './booking-resolver';

const NOW = new Date(2026, 11, 17, 10, 10);
const TOMORROW = '2026-12-18';
const taken: Booking = { id: 't', date: TOMORROW, start: '10:00', end: '11:00', title: 'Планёрка' };
const context: BookingFormContext = { date: TOMORROW, existing: [taken], now: NOW };
const options = {} as ResolverOptions<BookingFormValues>;

const resolve = (values: BookingFormValues, ctx: BookingFormContext = context) =>
  bookingResolver(values, ctx, options);

describe('bookingResolver', () => {
  it('returns values and no errors for a valid booking', async () => {
    const values = { start: '13:00', end: '14:00', title: 'Звонок' };
    expect(await resolve(values)).toEqual({ values, errors: {} });
  });

  it('puts TOO_LONG on end', async () => {
    const { errors } = await resolve({ start: '13:00', end: '15:30', title: '' });
    expect(errors.end).toMatchObject({
      type: 'TOO_LONG',
      message: 'Максимальная длительность — 2 часа',
    });
    expect(errors.start).toBeUndefined();
  });

  it('puts OVERLAP on start with the conflicting time', async () => {
    const { errors } = await resolve({ start: '10:30', end: '11:30', title: '' });
    expect(errors.start?.type).toBe('OVERLAP');
    expect(errors.start?.message).toContain('10:00–11:00');
  });

  it('puts TITLE_TOO_LONG on title', async () => {
    const { errors } = await resolve({ start: '13:00', end: '14:00', title: 'a'.repeat(101) });
    expect(errors.title).toMatchObject({
      type: 'TITLE_TOO_LONG',
      message: 'Название — не длиннее 100 символов',
    });
  });

  it('keeps only the first error per field', async () => {
    const { errors } = await resolve({ start: '08:15', end: '09:00', title: '' });
    expect(errors.start?.type).toBe('NOT_ALIGNED');
  });

  it('puts date-level issues into root', async () => {
    const { errors } = await resolve(
      { start: '13:00', end: '14:00', title: '' },
      { ...context, date: '2026-12-16' },
    );
    expect(errors.root).toMatchObject({
      type: 'PAST_DATE',
      message: 'Нельзя бронировать на прошедшую дату',
    });
  });

  it('asks to choose a time when start is empty', async () => {
    const { errors } = await resolve({ start: '', end: '', title: '' });
    expect(errors.start?.message).toBe('Выберите время');
    expect(errors.end?.message).toBe('Выберите время');
  });

  it('has a message for every validation issue code', async () => {
    const { ru } = await import('../../../i18n/ru');
    expect(Object.keys(ru.validation).sort()).toEqual(
      [
        'BOOKING_LOCKED',
        'INVALID_DATE',
        'INVALID_TIME',
        'NOT_ALIGNED',
        'OUTSIDE_WORKING_HOURS',
        'OVERLAP',
        'PAST_DATE',
        'PAST_TIME',
        'START_NOT_BEFORE_END',
        'TITLE_TOO_LONG',
        'TOO_LONG',
        'TOO_SHORT',
      ].sort(),
    );
  });
});
