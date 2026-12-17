import { withCurrentValue } from './time-options';

describe('withCurrentValue', () => {
  it('maps options to value/label pairs', () => {
    expect(withCurrentValue(['10:00', '10:30'], '10:00')).toEqual([
      { value: '10:00', label: '10:00' },
      { value: '10:30', label: '10:30' },
    ]);
  });

  it('keeps an unavailable current value, marked and sorted by time', () => {
    expect(withCurrentValue(['09:00', '11:00'], '10:00')).toEqual([
      { value: '09:00', label: '09:00' },
      { value: '10:00', label: '10:00 (недоступно)' },
      { value: '11:00', label: '11:00' },
    ]);
  });

  it('ignores an empty current value', () => {
    expect(withCurrentValue(['09:00'], '')).toEqual([{ value: '09:00', label: '09:00' }]);
  });
});
