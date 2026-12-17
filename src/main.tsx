import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { AppProviders } from './app/providers';
import './styles/tokens.css';
import './styles/global.css';

/** Starts the MSW worker unless mocks are explicitly disabled (they stay on in production). */
async function enableMocking(): Promise<void> {
  if (import.meta.env.VITE_USE_MOCKS === 'false') {
    return;
  }
  const { worker } = await import('./mocks/browser');
  await worker.start({ onUnhandledRequest: 'bypass', quiet: true });
}

function render(): void {
  const rootElement = document.getElementById('root');
  if (!rootElement) {
    throw new Error('Root element #root not found');
  }
  createRoot(rootElement).render(
    <StrictMode>
      <AppProviders>
        <App />
      </AppProviders>
    </StrictMode>,
  );
}

void enableMocking().then(render);
