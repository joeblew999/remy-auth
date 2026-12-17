import { createStart } from '@tanstack/react-start';
import { startMiddleware } from '../start';
import { service } from './service';

// The shared Start middleware (request ID, nonce CSP, server function log), as the app runs it, plus WebAssembly:
// Fumadocs 17 highlights code in the browser with a WebAssembly highlighter (/reference's examples, Ask AI's code),
// which a strict policy allows only with 'wasm-unsafe-eval' (https://fumadocs.dev/blog/v17). The app's policy has none.
export const startInstance = createStart(() =>
  startMiddleware({ service, csp: { enforced: true, reportPath: '/csp-report', wasm: true } }),
);
