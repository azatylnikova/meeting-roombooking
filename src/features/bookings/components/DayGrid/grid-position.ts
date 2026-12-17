import { SLOT_STEP_MIN, WORK_DAY_START_MIN } from '../../../../domain/constants';
import { toMinutes } from '../../../../domain/time';

/** CSS `grid-row` value for an interval: row 1 is the 09:00 slot, one row per 30 minutes. */
export function getGridRow(start: string, end: string): string {
  const startMin = toMinutes(start);
  const row = (startMin - WORK_DAY_START_MIN) / SLOT_STEP_MIN + 1;
  const span = (toMinutes(end) - startMin) / SLOT_STEP_MIN;
  return `${row} / span ${span}`;
}
