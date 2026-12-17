import { useCallback, useEffect, useState } from 'react';
import { isValidDate } from '../../domain/time';

const PARAM = 'date';

function readDateParam(): string | null {
  return new URLSearchParams(window.location.search).get(PARAM);
}

function resolveDate(getToday: () => string): string {
  const fromUrl = readDateParam();
  return fromUrl !== null && isValidDate(fromUrl) ? fromUrl : getToday();
}

/** Builds the current URL with `date` set, keeping other query params and the hash. */
function urlWithDate(date: string): string {
  const params = new URLSearchParams(window.location.search);
  params.set(PARAM, date);
  return `${window.location.pathname}?${params.toString()}${window.location.hash}`;
}

/** Rewrites the current history entry if its `date` param differs from `date`. */
function replaceDateInUrl(date: string): void {
  if (readDateParam() !== date) {
    window.history.replaceState(window.history.state, '', urlWithDate(date));
  }
}

/**
 * Selected date synced with the `?date=` query param.
 * A missing or invalid param resolves to `getToday()` and the URL is fixed in place.
 */
export function useDateParam(getToday: () => string): [date: string, setDate: (d: string) => void] {
  const [date, setDateState] = useState(() => resolveDate(getToday));

  useEffect(() => {
    replaceDateInUrl(date);
  }, [date]);

  useEffect(() => {
    const onPopState = () => {
      const next = resolveDate(getToday);
      replaceDateInUrl(next);
      setDateState(next);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [getToday]);

  const setDate = useCallback((next: string) => {
    if (!isValidDate(next)) {
      return;
    }
    if (readDateParam() !== next) {
      window.history.pushState(window.history.state, '', urlWithDate(next));
    }
    setDateState(next);
  }, []);

  return [date, setDate];
}
