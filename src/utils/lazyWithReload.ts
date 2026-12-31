import React, { ComponentType } from 'react';

const RELOAD_STORAGE_KEY = 'sweeto_stale_chunk_reload_ts';
const RELOAD_COOLDOWN_MS = 20_000;

export function isStaleChunkError(err: unknown): boolean {
  const msg =
    err instanceof Error
      ? err.message
      : typeof err === 'string'
      ? err
      : String(err ?? '');
  return /Failed to fetch dynamically imported module|Importing a module script failed|ChunkLoadError|Loading chunk|Loading CSS chunk|Unable to preload CSS/i.test(
    msg
  );
}

/**
 * Reloads the page at most once every 20 seconds when a stale deployment chunk 404s,
 * preventing infinite reload loops while seamlessly updating open tabs after a new Vercel deploy.
 */
export function reloadOnceForStaleChunk(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const lastTs = Number(sessionStorage.getItem(RELOAD_STORAGE_KEY) || '0');
    const now = Date.now();
    if (now - lastTs < RELOAD_COOLDOWN_MS) {
      return false;
    }
    sessionStorage.setItem(RELOAD_STORAGE_KEY, String(now));
    window.location.reload();
    return true;
  } catch {
    return false;
  }
}

/**
 * Drop-in replacement for React.lazy that automatically recovers from stale Vite chunk 404s
 * right after a new production deployment.
 */
export function lazyWithReload<T extends ComponentType<any>>(
  factory: () => Promise<{ default: T }>
): React.LazyExoticComponent<T> {
  return React.lazy(async () => {
    try {
      return await factory();
    } catch (err) {
      if (isStaleChunkError(err) && reloadOnceForStaleChunk()) {
        // Keep Suspense fallback visible until the browser completes reload
        return new Promise<{ default: T }>(() => {});
      }
      throw err;
    }
  });
}
