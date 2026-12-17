export const DELAY_STORAGE_KEY = 'mrb:dev:delay';

export const DELAY_OPTIONS = [0, 500, 2000] as const;
export type DelayMs = (typeof DELAY_OPTIONS)[number];
const DEFAULT_DELAY: DelayMs = 500;

export type DevControlsState = {
  delayMs: DelayMs;
  failNext500: boolean;
  failNextNetwork: boolean;
  conflictNext: boolean;
};

type Flag = 'failNext500' | 'failNextNetwork' | 'conflictNext';

function isDelayMs(value: number): value is DelayMs {
  return (DELAY_OPTIONS as readonly number[]).includes(value);
}

function readDelay(storage: Storage): DelayMs {
  const stored = Number(storage.getItem(DELAY_STORAGE_KEY));
  return storage.getItem(DELAY_STORAGE_KEY) !== null && isDelayMs(stored) ? stored : DEFAULT_DELAY;
}

/**
 * Demo switches read by the mock handlers. Snapshots are immutable so the state works
 * with useSyncExternalStore. The delay persists in storage; one-shot flags live in memory.
 */
export function createDevControls(storage: Storage) {
  let state: DevControlsState = {
    delayMs: readDelay(storage),
    failNext500: false,
    failNextNetwork: false,
    conflictNext: false,
  };
  const listeners = new Set<() => void>();

  const update = (patch: Partial<DevControlsState>): void => {
    state = { ...state, ...patch };
    listeners.forEach((listener) => listener());
  };

  /** Returns true once if the flag was set, and clears it. */
  const consume = (flag: Flag): boolean => {
    if (!state[flag]) return false;
    update({ [flag]: false });
    return true;
  };

  return {
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot: (): DevControlsState => state,

    setDelay(delayMs: DelayMs): void {
      storage.setItem(DELAY_STORAGE_KEY, String(delayMs));
      update({ delayMs });
    },
    setFailNext500: (value: boolean) => update({ failNext500: value }),
    setFailNextNetwork: (value: boolean) => update({ failNextNetwork: value }),
    setConflictNext: (value: boolean) => update({ conflictNext: value }),

    consumeFail500: () => consume('failNext500'),
    consumeFailNetwork: () => consume('failNextNetwork'),
    consumeConflict: () => consume('conflictNext'),

    /** Clears the one-shot flags; the delay is kept. */
    reset(): void {
      update({ failNext500: false, failNextNetwork: false, conflictNext: false });
    },
  };
}

export type DevControls = ReturnType<typeof createDevControls>;

export const devControls = createDevControls(window.localStorage);
