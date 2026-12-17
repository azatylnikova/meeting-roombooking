import { render } from '@testing-library/react';
import { App } from '../app/App';
import { AppProviders, createQueryClient } from '../app/providers';

type RenderAppOptions = {
  /** Path with query, e.g. '/?date=2026-12-20'. Defaults to '/'. */
  url?: string;
  /** Fake current time; only Date is faked, timers stay real. */
  now?: Date;
};

export function renderApp({
  url = '/',
  now = new Date(2026, 11, 17, 10, 0),
}: RenderAppOptions = {}) {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(now);
  window.history.replaceState({}, '', url);

  const queryClient = createQueryClient();
  const result = render(
    <AppProviders client={queryClient}>
      <App />
    </AppProviders>,
  );
  return { ...result, queryClient };
}
