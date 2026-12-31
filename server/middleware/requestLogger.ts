import crypto from 'crypto';
import type express from 'express';

/**
 * Structured request logger for API routes.
 * Assigns a correlation X-Request-Id and logs method, path, status, and latency
 * without ever logging request bodies, passwords, tokens, or secrets.
 */
export function requestLoggerMiddleware(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
): void {
  const start = Date.now();
  const requestId =
    (typeof req.headers['x-request-id'] === 'string' && req.headers['x-request-id'].trim()) ||
    crypto.randomBytes(6).toString('hex');

  res.setHeader('X-Request-Id', requestId);

  res.on('finish', () => {
    if (process.env.NODE_ENV === 'test') return;
    const durationMs = Date.now() - start;
    const entry = {
      ts: new Date().toISOString(),
      requestId,
      method: req.method,
      path: req.path,
      status: res.statusCode,
      durationMs,
    };
    if (res.statusCode >= 500) {
      console.error('[API]', JSON.stringify(entry));
    } else if (res.statusCode >= 400) {
      console.warn('[API]', JSON.stringify(entry));
    }
  });

  next();
}
