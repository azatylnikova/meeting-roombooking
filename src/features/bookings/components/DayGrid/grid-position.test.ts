import { getGridRow } from './grid-position';

describe('getGridRow', () => {
  it.each([
    ['09:00', '09:30', '1 / span 1'],
    ['10:00', '11:30', '3 / span 3'],
    ['17:30', '18:00', '18 / span 1'],
  ])('(%s, %s) → %s', (start, end, expected) => {
    expect(getGridRow(start, end)).toBe(expected);
  });
});
