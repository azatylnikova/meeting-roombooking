import '@testing-library/jest-dom/vitest';
import { server } from '../mocks/node';

beforeAll(() => {
  server.listen({ onUnhandledRequest: 'error' });
});

afterEach(() => {
  server.resetHandlers();
  window.localStorage.clear();
  vi.useRealTimers();
});

afterAll(() => {
  server.close();
});
