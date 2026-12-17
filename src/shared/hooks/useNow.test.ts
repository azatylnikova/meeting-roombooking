import { act, renderHook } from '@testing-library/react';
import { useNow } from './useNow';

describe('useNow', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 17, 10, 0, 30));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('ticks on minute boundaries and cleans up timers on unmount', () => {
    const { result, unmount } = renderHook(() => useNow());
    expect(result.current).toEqual(new Date(2026, 11, 17, 10, 0, 30));

    act(() => {
      vi.advanceTimersByTime(29_900);
    });
    expect(result.current).toEqual(new Date(2026, 11, 17, 10, 0, 30));

    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(result.current).toEqual(new Date(2026, 11, 17, 10, 1, 0));

    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(result.current).toEqual(new Date(2026, 11, 17, 10, 2, 0));

    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('cleans up the initial timeout when unmounted before the first tick', () => {
    const { unmount } = renderHook(() => useNow());
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
