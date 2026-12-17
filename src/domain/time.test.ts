import {
  addDays,
  compareDates,
  formatLocalDate,
  fromMinutes,
  isValidDate,
  isValidTime,
  nowMinutes,
  parseLocalDate,
  toMinutes,
} from './time';

describe('toMinutes / fromMinutes', () => {
  it.each([
    ['00:00', 0],
    ['09:00', 540],
    ['10:30', 630],
    ['23:59', 1439],
  ])('converts %s <-> %i', (hhmm, minutes) => {
    expect(toMinutes(hhmm)).toBe(minutes);
    expect(fromMinutes(minutes)).toBe(hhmm);
  });

  it('round-trips', () => {
    expect(fromMinutes(toMinutes('17:30'))).toBe('17:30');
    expect(toMinutes(fromMinutes(65))).toBe(65);
  });
});

describe('isValidTime', () => {
  it.each(['00:00', '09:00', '23:59'])('accepts %s', (s) => {
    expect(isValidTime(s)).toBe(true);
  });

  it.each(['9:00', '24:00', '10:60', 'abc', ''])('rejects %s', (s) => {
    expect(isValidTime(s)).toBe(false);
  });
});

describe('isValidDate', () => {
  it.each(['2026-02-30', '2026-13-01', '2026-1-01', '2026-00-10', '2026-12-32', ''])(
    'rejects %s',
    (s) => {
      expect(isValidDate(s)).toBe(false);
    },
  );

  it.each(['2024-02-29', '2026-12-17', '2027-01-01'])('accepts %s', (s) => {
    expect(isValidDate(s)).toBe(true);
  });

  it('rejects Feb 29 in a non-leap year', () => {
    expect(isValidDate('2026-02-29')).toBe(false);
  });
});

describe('formatLocalDate', () => {
  it('uses local calendar date, not UTC', () => {
    expect(formatLocalDate(new Date(2026, 11, 17, 23, 30))).toBe('2026-12-17');
    expect(formatLocalDate(new Date(2026, 0, 1, 0, 5))).toBe('2026-01-01');
  });
});

describe('addDays', () => {
  it('crosses year boundary', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('goes back across month boundary', () => {
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('returns the same date for 0', () => {
    expect(addDays('2026-12-17', 0)).toBe('2026-12-17');
  });
});

describe('compareDates', () => {
  it('returns -1, 0, 1', () => {
    expect(compareDates('2026-12-16', '2026-12-17')).toBe(-1);
    expect(compareDates('2026-12-17', '2026-12-17')).toBe(0);
    expect(compareDates('2027-01-01', '2026-12-31')).toBe(1);
  });
});

describe('nowMinutes', () => {
  it('ignores seconds', () => {
    expect(nowMinutes(new Date(2026, 11, 17, 10, 10, 59))).toBe(610);
  });
});

describe('parseLocalDate', () => {
  it('returns local midnight of the date', () => {
    const d = parseLocalDate('2026-12-17');
    expect(d.getFullYear()).toBe(2026);
    expect(d.getMonth()).toBe(11);
    expect(d.getDate()).toBe(17);
    expect(d.getHours()).toBe(0);
    expect(d.getMinutes()).toBe(0);
  });
});
