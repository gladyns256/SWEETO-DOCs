import { describe, expect, it, vi } from 'vitest';
import type express from 'express';
import {
  createRateLimiter,
  securityHeadersMiddleware,
} from '../server/middleware/security.js';

function createMockReqRes(ip: string) {
  const headers: Record<string, string> = {};
  let statusCode = 200;
  let body: unknown = null;

  const req = {
    headers: { 'x-forwarded-for': ip },
    socket: { remoteAddress: ip },
  } as unknown as express.Request;

  const res = {
    setHeader(k: string, v: string) {
      headers[k.toLowerCase()] = v;
    },
    status(code: number) {
      statusCode = code;
      return this;
    },
    json(payload: unknown) {
      body = payload;
      return this;
    },
  } as unknown as express.Response;

  return {
    req,
    res,
    getHeaders: () => headers,
    getStatus: () => statusCode,
    getBody: () => body,
  };
}

describe('server/middleware/security', () => {
  it('sets essential security headers', () => {
    const { req, res, getHeaders } = createMockReqRes('10.0.0.1');
    const next = vi.fn();
    securityHeadersMiddleware(req, res, next);
    expect(next).toHaveBeenCalledOnce();
    const h = getHeaders();
    expect(h['x-content-type-options']).toBe('nosniff');
    expect(h['x-frame-options']).toBe('DENY');
    expect(h['referrer-policy']).toBe('strict-origin-when-cross-origin');
    expect(h['permissions-policy']).toContain('camera=(self)');
  });

  it('enforces per-IP rate limiting and returns 429 with Retry-After', () => {
    const limiter = createRateLimiter({
      windowMs: 60_000,
      max: 2,
      keyPrefix: 'test',
    });

    const r1 = createMockReqRes('203.0.113.10');
    const next1 = vi.fn();
    limiter(r1.req, r1.res, next1);
    expect(next1).toHaveBeenCalledOnce();
    expect(r1.getHeaders()['x-ratelimit-remaining']).toBe('1');

    const r2 = createMockReqRes('203.0.113.10');
    const next2 = vi.fn();
    limiter(r2.req, r2.res, next2);
    expect(next2).toHaveBeenCalledOnce();
    expect(r2.getHeaders()['x-ratelimit-remaining']).toBe('0');

    // 3rd request from same IP should be blocked with 429
    const r3 = createMockReqRes('203.0.113.10');
    const next3 = vi.fn();
    limiter(r3.req, r3.res, next3);
    expect(next3).not.toHaveBeenCalled();
    expect(r3.getStatus()).toBe(429);
    expect(r3.getHeaders()['retry-after']).toBeDefined();

    // Different IP should still be allowed
    const otherIp = createMockReqRes('203.0.113.99');
    const nextOther = vi.fn();
    limiter(otherIp.req, otherIp.res, nextOther);
    expect(nextOther).toHaveBeenCalledOnce();
  });
});
