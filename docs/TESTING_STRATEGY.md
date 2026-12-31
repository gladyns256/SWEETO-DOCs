# SWEETO DOCs — Testing & QA Strategy

## Test Pyramid
1. **Static Verification (`npm run lint`)**: Strict TypeScript check (`tsc --noEmit`) across frontend, server, and API entry points.
2. **Unit & API Integration Tests (`npm test` via Vitest)**:
   - Environment sanitization & configuration (`tests/envConfig.test.ts`)
   - Security headers & rate limiting behavior (`tests/securityMiddleware.test.ts`)
   - Express API contract tests (`tests/apiHealthAndAuth.test.ts`)
   - URL routing & deep-link parsing (`tests/urlRouting.test.ts`)
   - Plan & template entitlement rules (`tests/templateAccess.test.ts`)
3. **Production Build Verification (`npm run build`)**: Confirms Vite client bundle, code-split studio chunks, and `public/` crawler assets (`robots.txt`, `sitemap.xml`, `llms.txt`).
4. **End-to-End Browser & Mobile QA (Stage 11 — Playwright)**:
   - Desktop (1440×900) and Mobile (375×812) user journeys across all studios.
   - Cross-user Postgres RLS isolation verification.
   - Backup & restore verification drill.
