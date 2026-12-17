import '@testing-library/jest-dom/vitest';
import { configure } from '@testing-library/react';
import { devControls } from '../mocks/dev-controls';
import { server } from '../mocks/node';

// Integration tests go through MSW and React Query; under parallel load the default
// 1 s for findBy/waitFor is too tight and makes them flaky.
configure({ asyncUtilTimeout: 3000 });

beforeAll(() => {
  devControls.setDelay(0);
  server.listen({ onUnhandledRequest: 'error' });
});

afterEach(() => {
  server.resetHandlers();
  window.localStorage.clear();
  devControls.reset();
  devControls.setDelay(0);
  vi.useRealTimers();
});

afterAll(() => {
  server.close();
});
