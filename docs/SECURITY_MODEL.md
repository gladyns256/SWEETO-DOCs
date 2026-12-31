# SWEETO DOCs — Security Model

## Implemented Controls (Stage 1)
1. **HTTP Security Headers (`server/middleware/security.ts`)**
   - `X-Content-Type-Options: nosniff`
   - `X-Frame-Options: DENY`
   - `Referrer-Policy: strict-origin-when-cross-origin`
   - `Permissions-Policy: camera=(self), microphone=(), geolocation=()`
   - `Strict-Transport-Security` enabled in production/Vercel; `X-Powered-By` disabled.
2. **Sliding-Window Rate Limiting (`server/middleware/security.ts`)**
   - Auth (`/api/auth/login`, `/api/auth/signup`): 30 requests / 15 min per IP
   - AI & Parsing (`/api/ai/*`, `/api/extract-template`, `/api/parse-*`, `/api/convert/*`): 45 requests / 10 min per IP
   - General API baseline: 240 requests / 5 min per IP
   - Returns `429 Too Many Requests` with `Retry-After` and `X-RateLimit-*` headers.
3. **Structured Request Logging (`server/middleware/requestLogger.ts`)**
   - Assigns `X-Request-Id` correlation IDs and logs method, path, status, and duration without logging secrets, tokens, or bodies.
4. **Secret Hygiene**
   - `.env` and `.data/` are gitignored; `cleanEnvValue` strips accidental quotes/whitespace; `/api/health` never exposes secrets.
5. **Origin Validation & HttpOnly Sessions**
   - Mutating auth/workspace endpoints verify trusted origins (`isTrustedOrigin`) and use salted `scrypt` password hashing + `HttpOnly` cookies.

## Mandatory Pre-Launch Controls (Stages 2–11)
- Migrate to **Supabase Auth** with email verification, password reset, and **mandatory MFA for administrators**.
- Enforce **Postgres RLS** across all user and workspace tables and verify with automated cross-user isolation tests.
- Serve all private user files via **short-lived signed URLs** from private Supabase Storage buckets.
- Never render uploaded HTML or SVG as trusted DOM; validate file magic bytes, enforce strict size quotas, and integrate malware scanning on uploaded files.
- Upgrade rate limiting to Redis/Upstash for multi-instance serverless consistency.
- Separate admin authorization with zero public admin signup and audited access logs.
