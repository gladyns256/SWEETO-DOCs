# SWEETO DOCs — API Specification

All API routes are mounted under `/api/*` and served by Express locally (`server.ts`) and via Vercel Node ESM serverless (`api/index.ts` + `vercel.json` rewrite).

## Health & Diagnostics
- `GET /api/health` (`?refresh=1` optional) — Returns `{ ok, service, aiConfigured, rateLimiting, uptimeSeconds, storage }`. Never exposes secrets.

## Authentication & Workspace Sync
- `POST /api/auth/signup` — Create account (rate limited)
- `POST /api/auth/login` — Authenticate & issue session cookie/token (rate limited)
- `GET /api/auth/me` (`?optional=1` returns `200 { authenticated: false }` for guests)
- `POST /api/auth/logout` — Revoke session & clear cookie
- `GET /api/workspace` — Fetch authenticated user workspace snapshot
- `PUT /api/workspace` — Persist authenticated user workspace snapshot

## Templates & Parsing
- `GET /api/community-templates` — List shared extracted templates
- `POST /api/community-templates` — Publish template
- `DELETE /api/community-templates/:id` — Delete owned template
- `POST /api/extract-template` — Extract layout/colors from uploaded CV or letter (rate limited)
- `POST /api/parse-document` — Parse uploaded CV PDF/DOCX/Image into structured CV JSON (rate limited)
- `POST /api/parse-cover-letter` — Parse uploaded cover letter (rate limited)

## AI Document, CV & Career Endpoints (All Rate Limited, Gemini `gemini-3.5-flash-lite`)
- `POST /api/ai/document-studio` — AI Copilot (edit/rewrite/translate/review) & complete document generator (Visa, official letters, contracts)
- `POST /api/ai/draft-document` — Draft CV or cover letter from plain-language note
- `POST /api/ai/rewrite` — Rewrite/polish section text
- `POST /api/ai/review` — ATS & content quality score/review
- `POST /api/ai/tailor` — Tailor CV/letter to target job description
- `POST /api/ai/assistant` — Contextual inline assistant
- `POST /api/ai/section-guide` — Beginner guidance & suggestions per CV section
- `POST /api/ai/resignation-letter` — Generate resignation letter
- `POST /api/ai/generate-skills` — Generate role-matched skills
- `POST /api/ai/generate-summary` — Generate 3 professional summary options
- `POST /api/ai/headshot-review` — ICAO biometric passport & CV portrait compliance review
- `POST /api/ai/career-test` — Career profile analysis
- `POST /api/ai/job-search` — Job search recommendations
- `POST /api/ai/interview-prep` — Interview question generator & answer evaluator

## Document Conversion
- `POST /api/convert/extract-document` — Transcribe PDF/Image into structured Word blocks
- `POST /api/convert/docx-to-text` — Extract clean text from `.docx` ZIP XML
