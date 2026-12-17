import '@testing-library/jest-dom/vitest';
import { devControls } from '../mocks/dev-controls';
import { server } from '../mocks/node';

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
