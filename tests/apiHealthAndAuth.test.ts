import http from 'http';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

let server: http.Server | null = null;
let baseUrl = '';

beforeAll(async () => {
  process.env.VERCEL = '1';
  process.env.NODE_ENV = 'test';
  // Keep API contract tests fast and deterministic without live Supabase network probes
  // (Setting empty strings prevents dotenv/config from repopulating them from .env)
  process.env.SUPABASE_URL = '';
  process.env.SUPABASE_PROJECT_REF = '';
  process.env.SUPABASE_SECRET_KEY = '';
  process.env.SUPABASE_SERVICE_ROLE_KEY = '';

  const { createApiApp } = await import('../server.js');
  const app = createApiApp();
  server = http.createServer(app);
  await new Promise<void>((resolve) => server!.listen(0, '127.0.0.1', () => resolve()));
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;
  baseUrl = `http://127.0.0.1:${port}`;
}, 60_000);

afterAll(async () => {
  if (!server) return;
  await new Promise<void>((resolve) => server!.close(() => resolve()));
});

describe('API Health, Security Headers & Guest Auth', () => {
  it('GET /api/health returns 200 with security headers and no X-Powered-By', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    expect(res.status).toBe(200);
    expect(res.headers.get('x-powered-by')).toBeNull();
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(res.headers.get('x-frame-options')).toBe('DENY');
    expect(res.headers.get('x-request-id')).toBeTruthy();

    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.rateLimiting).toBe(true);
    expect(body.storage).toBeDefined();
  });

  it('GET /api/auth/me?optional=1 returns 200 unauthenticated for guest', async () => {
    const res = await fetch(`${baseUrl}/api/auth/me?optional=1`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.authenticated).toBe(false);
    expect(body.user).toBeNull();
  });

  it('returns 400 JSON on malformed JSON payload', async () => {
    const res = await fetch(`${baseUrl}/api/ai/section-guide`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"broken": ',
    });
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBeTruthy();
  });
});
