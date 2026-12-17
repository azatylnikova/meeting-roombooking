import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { devControls } from '../mocks/dev-controls';
import { server } from '../mocks/node';

// Integration tests go through MSW and React Query; under parallel load the default
// 1 s for findBy/waitFor is too tight and makes them flaky.
configure({ asyncUtilTimeout: 3000 });

/** Lets requests still in flight from the finished test reach the mock server. */
const STRAGGLER_GRACE_MS = 20;

beforeAll(() => {
  devControls.setDelay(0);
  server.listen({ onUnhandledRequest: 'error' });
});

afterEach(async () => {
  // Unmount first, then let leftover requests settle, so they can neither consume the
  // next test's one-shot flags nor write into its storage.
  cleanup();
  await new Promise((resolve) => setTimeout(resolve, STRAGGLER_GRACE_MS));
  server.resetHandlers();
  window.localStorage.clear();
  devControls.reset();
  devControls.setDelay(0);
  vi.useRealTimers();
});

afterAll(() => {
  server.close();
});
