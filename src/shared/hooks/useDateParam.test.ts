import { act, renderHook } from '@testing-library/react';
import { useDateParam } from './useDateParam';

const TODAY = '2026-12-17';
const getToday = () => TODAY;

describe('useDateParam', () => {
  beforeEach(() => {
    window.history.replaceState({}, '', '/');
  });

  it('falls back to today and fixes the URL via replaceState when the param is missing', () => {
    const replaceSpy = vi.spyOn(window.history, 'replaceState');
    const lengthBefore = window.history.length;

    const { result } = renderHook(() => useDateParam(getToday));

    expect(result.current[0]).toBe(TODAY);
    expect(window.location.search).toBe(`?date=${TODAY}`);
    expect(replaceSpy).toHaveBeenCalled();
    expect(window.history.length).toBe(lengthBefore);
    replaceSpy.mockRestore();
  });

  it('reads a valid date from the URL', () => {
    window.history.replaceState({}, '', '/?date=2026-12-20');
    const { result } = renderHook(() => useDateParam(getToday));
    expect(result.current[0]).toBe('2026-12-20');
  });

  it('falls back to today for an invalid date and fixes the URL', () => {
    window.history.replaceState({}, '', '/?date=2026-13-45');
    const { result } = renderHook(() => useDateParam(getToday));
    expect(result.current[0]).toBe(TODAY);
    expect(window.location.search).toBe(`?date=${TODAY}`);
  });

  it('keeps other query params when fixing the URL', () => {
    window.history.replaceState({}, '', '/?foo=bar');
    renderHook(() => useDateParam(getToday));
    const params = new URLSearchParams(window.location.search);
    expect(params.get('foo')).toBe('bar');
    expect(params.get('date')).toBe(TODAY);
  });

  it('setDate pushes a new history entry and updates the value', () => {
    const { result } = renderHook(() => useDateParam(getToday));
    const lengthBefore = window.history.length;

    act(() => {
      result.current[1]('2026-12-18');
    });

    expect(result.current[0]).toBe('2026-12-18');
    expect(window.location.search).toBe('?date=2026-12-18');
    expect(window.history.length).toBe(lengthBefore + 1);
  });

  it('setDate ignores invalid values', () => {
    const { result } = renderHook(() => useDateParam(getToday));
    const lengthBefore = window.history.length;

    act(() => {
      result.current[1]('2026-02-30');
    });

    expect(result.current[0]).toBe(TODAY);
    expect(window.location.search).toBe(`?date=${TODAY}`);
    expect(window.history.length).toBe(lengthBefore);
  });

  it('updates the value on popstate', () => {
    const { result } = renderHook(() => useDateParam(getToday));

    act(() => {
      window.history.pushState({}, '', '/?date=2026-12-25');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });

    expect(result.current[0]).toBe('2026-12-25');
  });

  it('stops listening to popstate after unmount', () => {
    const removeSpy = vi.spyOn(window, 'removeEventListener');
    const { unmount } = renderHook(() => useDateParam(getToday));
    unmount();
    expect(removeSpy).toHaveBeenCalledWith('popstate', expect.any(Function));
    removeSpy.mockRestore();
  });
});
