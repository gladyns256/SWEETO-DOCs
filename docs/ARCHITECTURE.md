# SWEETO DOCs — System Architecture

## Architectural Baseline
- **Frontend:** React 19 + TypeScript + Vite 8 + Tailwind CSS 4 (`src/`)
- **Backend API:** Modular Express + TypeScript (`server.ts`, `server/`, `api/index.ts` for Vercel serverless)
- **Database:** Supabase PostgreSQL with Row Level Security (RLS)
- **Authentication:** Transitioning from custom scrypt sessions (Stage 1) to Supabase Auth with email verification, password reset, MFA, and device session revocation (Stage 2)
- **Document Processing:**
  - Browser-first: `pdfjs-dist` (PDF rendering/text), `pdf-lib` (vector PDF generation/flattening), `docx` (Word export), `tesseract.js` (`fra+eng` scanned OCR with paper-color blending)
  - Target Stage 4–5: Tiptap / ProseMirror rich document engine + dedicated async worker service for heavy PDF/DOCX/mail-merge jobs
- **AI Layer:** Provider-independent adapter (`server/adapters/ai.ts`) backed by Google Gemini (`gemini-3.5-flash-lite`) initially
- **Billing Layer:** Provider abstraction (Stage 9) for West African Mobile Money (CinetPay / FedaPay / Paystack / Wave) + Cards with server-side webhook verification

## Directory Layout
```
api/                Vercel Node ESM serverless entry (api/index.ts)
docs/               Self-documenting engineering specs & checklists
public/             Crawler & static files (robots.txt, sitemap.xml, llms.txt)
server/
  adapters/         Provider-independent adapters (ai.ts; future billing.ts, email.ts)
  config/           Sanitized environment config & model constants (env.ts)
  middleware/       Security headers, sliding-window rate limiting, structured logger
  supabaseStore.ts  Persistence abstraction with Supabase Postgres + local fallback
src/
  components/       UI views & lazy-loaded studios + top-level ErrorBoundary
  data/             Bilingual i18n, templates, country presets, plan rules
  types/            Shared TypeScript domain types
  utils/            Routing, OCR, PDF/Word converters, export & workspace helpers
supabase/           SQL migrations & RLS schema definitions
tests/              Vitest unit, middleware & API integration tests
```

## Frontend Code-Splitting & Routing
- Heavy studios (`DocumentEditorModal`, `DocumentConverterModal`, `HeadshotProModal`, `InvoiceStudioModal`, `SmartLetterStudioModal`, `CareerSuiteModal`) are code-split via `React.lazy` + `<Suspense>` so mobile users on 3G/4G connections load the home screen quickly.
- `src/utils/urlRouting.ts` synchronizes clean URLs (`/`, `/library`, `/templates`, `/cv`, `/letters`, `/profile`, `/auth`) and direct studio deep links (`/pdf-editor`, `/converter`, `/smart-letters`, `/invoices`, `/passport-photo`) with browser History (`pushState`/`popstate`).
