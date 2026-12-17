import { formatDayTitle } from './format';

describe('formatDayTitle', () => {
  it('formats a date as day and genitive month in Russian', () => {
    expect(formatDayTitle('2026-12-17')).toBe('17 декабря');
  });
});
