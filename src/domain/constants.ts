export const WORK_DAY_START = '09:00'; // 540 min
export const WORK_DAY_END = '18:00'; // 1080 min
export const SLOT_STEP_MIN = 30;
export const MIN_DURATION_MIN = 30;
export const MAX_DURATION_MIN = 120;
export const TITLE_MAX_LENGTH = 100;

export const WORK_DAY_START_MIN = 540;
export const WORK_DAY_END_MIN = 1080;
export const SLOTS_PER_DAY = (WORK_DAY_END_MIN - WORK_DAY_START_MIN) / SLOT_STEP_MIN; // 18
