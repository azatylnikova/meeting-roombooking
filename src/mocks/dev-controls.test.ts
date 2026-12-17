import { createDevControls, DELAY_STORAGE_KEY } from './dev-controls';

describe('createDevControls', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('defaults to a 500 ms delay and no flags', () => {
    expect(createDevControls(window.localStorage).getSnapshot()).toEqual({
      delayMs: 500,
      failNext500: false,
      failNextNetwork: false,
      conflictNext: false,
    });
  });

  it('persists the delay in storage', () => {
    const controls = createDevControls(window.localStorage);
    controls.setDelay(2000);
    expect(window.localStorage.getItem(DELAY_STORAGE_KEY)).toBe('2000');
    expect(createDevControls(window.localStorage).getSnapshot().delayMs).toBe(2000);
  });

  it('ignores an invalid stored delay', () => {
    window.localStorage.setItem(DELAY_STORAGE_KEY, '42');
    expect(createDevControls(window.localStorage).getSnapshot().delayMs).toBe(500);
  });

  it.each([
    ['setFailNext500', 'consumeFail500'],
    ['setFailNextNetwork', 'consumeFailNetwork'],
    ['setConflictNext', 'consumeConflict'],
  ] as const)('%s / %s fires exactly once', (setter, consume) => {
    const controls = createDevControls(window.localStorage);
    expect(controls[consume]()).toBe(false);
    controls[setter](true);
    expect(controls[consume]()).toBe(true);
    expect(controls[consume]()).toBe(false);
  });

  it('keeps flags in memory only', () => {
    const controls = createDevControls(window.localStorage);
    controls.setFailNext500(true);
    expect(createDevControls(window.localStorage).getSnapshot().failNext500).toBe(false);
  });

  it('notifies subscribers and returns a new snapshot on change', () => {
    const controls = createDevControls(window.localStorage);
    const listener = vi.fn();
    const unsubscribe = controls.subscribe(listener);
    const before = controls.getSnapshot();

    controls.setConflictNext(true);

    expect(listener).toHaveBeenCalledTimes(1);
    expect(controls.getSnapshot()).not.toBe(before);
    expect(controls.getSnapshot().conflictNext).toBe(true);
    expect(before.conflictNext).toBe(false);

    unsubscribe();
    controls.setConflictNext(false);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('keeps the same snapshot while nothing changes', () => {
    const controls = createDevControls(window.localStorage);
    expect(controls.getSnapshot()).toBe(controls.getSnapshot());
  });

  it('reset clears flags but keeps the delay', () => {
    const controls = createDevControls(window.localStorage);
    controls.setDelay(0);
    controls.setFailNext500(true);
    controls.setFailNextNetwork(true);
    controls.setConflictNext(true);

    controls.reset();

    expect(controls.getSnapshot()).toEqual({
      delayMs: 0,
      failNext500: false,
      failNextNetwork: false,
      conflictNext: false,
    });
  });
});
