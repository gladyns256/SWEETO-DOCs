import type { IncomingMessage, ServerResponse } from 'http';
import { createApiApp } from '../server';

const app = createApiApp();

export default function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.url && req.url.startsWith('/api/index')) {
    try {
      const parsed = new URL(req.url, 'http://localhost');
      const origPath = parsed.searchParams.get('__path');
      if (origPath) {
        parsed.searchParams.delete('__path');
        const qs = parsed.searchParams.toString();
        req.url = `/api/${origPath.replace(/^\/+/, '')}${qs ? `?${qs}` : ''}`;
      }
    } catch {
      // Keep original req.url if URL parsing fails
    }
  }
  return app(req as Parameters<typeof app>[0], res as Parameters<typeof app>[1]);
}
