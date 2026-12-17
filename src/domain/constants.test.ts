import {
  SLOT_STEP_MIN,
  SLOTS_PER_DAY,
  WORK_DAY_END,
  WORK_DAY_END_MIN,
  WORK_DAY_START,
  WORK_DAY_START_MIN,
} from './constants';
import { toMinutes } from './time';

describe('working day constants', () => {
  it('keeps minute values in sync with HH:mm values', () => {
    expect(WORK_DAY_START_MIN).toBe(toMinutes(WORK_DAY_START));
    expect(WORK_DAY_END_MIN).toBe(toMinutes(WORK_DAY_END));
  });

  it('has 18 slots of 30 minutes', () => {
    expect(SLOT_STEP_MIN).toBe(30);
    expect(SLOTS_PER_DAY).toBe(18);
  });
});
