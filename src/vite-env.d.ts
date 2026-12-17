/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Set to 'false' to disable MSW and talk to a real backend. Mocks are on by default. */
  readonly VITE_USE_MOCKS?: string;
  /** Base URL of a real backend; empty means same origin. */
  readonly VITE_API_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
