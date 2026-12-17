import { SLOT_STEP_MIN, WORK_DAY_END_MIN, WORK_DAY_START_MIN } from './constants';
import { compareDates, formatLocalDate, fromMinutes, nowMinutes } from './time';
import type { DaySlot } from './types';

/** Half-hour slots of the working day; a slot is past once its start has been reached. */
export function buildDaySlots(date: string, now: Date): DaySlot[] {
  const dateVsToday = compareDates(date, formatLocalDate(now));
  const currentMinutes = nowMinutes(now);
  const slots: DaySlot[] = [];

  for (let start = WORK_DAY_START_MIN; start < WORK_DAY_END_MIN; start += SLOT_STEP_MIN) {
    const isPast = dateVsToday < 0 || (dateVsToday === 0 && start <= currentMinutes);
    slots.push({
      start: fromMinutes(start),
      end: fromMinutes(start + SLOT_STEP_MIN),
      status: isPast ? 'past' : 'free',
    });
  }

  return slots;
}
