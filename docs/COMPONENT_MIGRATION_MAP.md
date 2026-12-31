# SWEETO DOCs — Complete 43-Component Repository Audit & 19-Page Migration Map

Every existing component in `src/components/` mapped to the target 19-page architecture so working features are preserved while technical debt is systematically replaced.

## 1. Existing Component Inventory (43 Files) → Target Disposition

| Existing File | Lines | Target Page / Role | Action | Engineering Notes |
| :--- | :---: | :--- | :--- | :--- |
| `App.tsx` | 4,347 | Global Router & App Shell | **Split & Refactor** | Extract into `AppShell`, `PublicLayout`, `AuthLayout`, `EditorLayout`, `AdminLayout`, and domain state stores. |
| `HomeLandingPage.tsx` | 2,142 | **Page 1** (`/`) | **Retain & Polish** | Keep strong 6-Studio showcase; connect CTAs to real `/app/*` & `/pricing` routes; add live product previews. |
| `WorkspaceHub.tsx` | 1,245 | **Page 2** (`/app/dashboard`) | **Consolidate → Dashboard** | Merge quick actions, recent/starred/shared docs, storage meter & activity into unified `/app/dashboard`. |
| `MyLibraryView.tsx` | 1,737 | **Page 3** (`/app/documents`) | **Upgrade → My Documents** | Add left file-type sidebar, grid/list toggle, folders, multi-select bulk bar, and Trash view. |
| `DocumentEditorModal.tsx` | 2,579 | **Page 4** (`/app/editor/:id`) & **Page 5** (`/app/pdf`) | **Split into 2 Dedicated Pages** | Separate **Word Editor** (upgrade to Tiptap/ProseMirror 5-zone layout) from **PDF Studio** (3-column 6-category workspace; reuse OCR + canvas + signature logic). |
| `DocumentAICopilotPanel.tsx` | 515 | **Page 4** Right AI Panel & **Page 11** (`/app/ai-studio`) | **Retain & Extend** | Reuse Copilot + Complete Generator; extend with diff preview ("Compare versions / Accept changes"). |
| `AccordionCVEditor.tsx` | 3,130 | **Page 6** (`/app/cv-builder`) | **Retain & Modularize** | Wrap in dedicated 3-column CV Builder page (`Form | Live Preview | Design & AI`). |
| `CVDocumentPreview.tsx` | 1,478 | **Page 6** Center Canvas | **Retain** | Core A4/US Letter CV renderer. |
| `CVQrCodeBadge.tsx` | ~90 | **Page 6** CV Widget | **Retain** | Reusable QR badge for printed CVs. |
| `PreviewDesk.tsx` | 1,292 | **Page 6** & **Page 7** Full Preview | **Retain** | Keep live print/export desk. |
| `ExtractedTemplateRenderer.tsx` | ~300 | **Page 6 / 7 / 12** | **Retain** | Powers imported custom layout rendering. |
| `SmartLetterStudioModal.tsx` | 1,530 | **Page 7** (`/app/letter-studio`) | **Promote to Full Page** | 3-column Letter Studio (`Form | Preview | Templates & AI`); absorb `ResignationLetterModal`. |
| `CoverLetterEditor.tsx` | ~700 | **Page 7** (`/app/letter-studio`) | **Merge into Page 7** | Unify cover letters and official letters under one 3-column Letter Studio. |
| `CoverLetterPreview.tsx` | ~500 | **Page 7** Preview | **Retain** | Reuse A4 letter typography & letterhead layouts. |
| `CoverLetterMiniPoster.tsx` | ~180 | **Page 12** Template Card | **Retain** | Thumbnail renderer for letter templates. |
| `ResignationLetterModal.tsx` | ~450 | **Page 7** (Category) | **Remove / Merge** | Redundant once unified inside Letter Studio categories. |
| `InvoiceStudioModal.tsx` | 1,187 | **Page 8** (`/app/business-documents`) | **Promote & Expand** | Expand from Invoice/Quote/Receipt to also support Purchase Order, Delivery Note, Credit Note, Pro Forma, Expense Report. |
| `HeadshotProModal.tsx` | 2,252 | **Page 9** (`/app/photo-studio`) | **Promote & Modularize** | Split canvas/cutout/webcam/export into clean modules inside `/app/photo-studio`. |
| `DocumentConverterModal.tsx` | 2,417 | **Page 10** (`/app/converter`) | **Promote to Full Page** | Keep free compression/merge/split + add smart From→To filter, conversion queue & history. |
| `AIAssistantDrawer.tsx` | ~400 | **Page 11** (`/app/ai-studio`) & Global Helper | **Retain & Integrate** | Connect with standalone 3-column `/app/ai-studio`. |
| `AIDraftModal.tsx` | ~350 | **Page 6 / 7 / 11** | **Retain** | Guided AI document drafter. |
| `AIReviewModal.tsx` | 1,476 | **Page 6 / 11** | **Retain** | ATS check & tailoring inspector. |
| `InlineAIActions.tsx` | ~200 | **Page 4 / 6 / 7** | **Retain** | Contextual rewrite/polish controls. |
| `SectionExplainer.tsx` | ~220 | **Page 6** | **Retain** | Beginner guidance cards per CV section. |
| `TemplatesHubView.tsx` | 1,632 | **Page 12** (`/templates` & `/app/templates`) | **Upgrade → Marketplace** | Add left filter sidebar, favorites, Academic/Legal/Corporate/HR/Education categories, template preview page. |
| `ProfessionTemplateBrowserModal.tsx` | ~450 | **Page 12** | **Merge into Page 12** | Consolidate into unified Marketplace filter drawer. |
| `TemplateExtractorModal.tsx` | ~550 | **Page 12** ("Import Template") | **Retain** | Keep layout extractor & connect to private templates / admin approval queue. |
| `AppSidebarDrawer.tsx` | ~650 | **Global App Shell** | **Upgrade** | Desktop collapsible sidebar (`248px`/`68px`) + mobile drawer + Personal/Business workspace switcher. |
| `NotificationToggle.tsx` | ~250 | **Page 14** (`/app/notifications`) & Topbar | **Extend** | Keep topbar bell popover + add full `/app/notifications` center with categories & preferences. |
| `ProfilePage.tsx` | ~850 | **Page 15** (`/app/settings`) | **Upgrade → Settings** | Expand into 9-section Account Settings (Profile, Security/MFA/Sessions, Preferences, Notifications, Storage, Subscription, Payments, Privacy/Export/Delete, Integrations). |
| `AuthPage.tsx` | 1,124 | **Auth Flow** (`/auth/*`) | **Upgrade** | Connect to Supabase Auth + add Verify Email, Forgot Password, Reset Password, and MFA challenge views. |
| `PricingPlansSection.tsx` | ~450 | **Page 17** (`/pricing`) | **Promote & Align** | Ensure Free / Professional / Business limits match backend entitlements 1:1. |
| `ExportPaymentModal.tsx` | 285 | **Billing Checkout** | **Replace Payment Handler** | Keep clean Mobile Money + Card UI; wire real server-verified gateway + webhooks (remove simulated client unlock). |
| `HubUtilityModals.tsx` | ~400 | **Page 18** (`/help`) | **Promote → Help Center** | Upgrade into searchable `/help` center with articles, tutorials & real support contact form. |
| `LegalInfoModal.tsx` | 513 | **Public Legal** (`/privacy`, `/terms`) | **Promote + Keep Modal** | Add standalone crawlable `/privacy` & `/terms` pages (including Côte d'Ivoire Law No. 2013-450 & e-signature notice). |
| `CookieConsentBanner.tsx` | ~300 | **Global Privacy** | **Retain** | Keep consent controls. |
| `CountryResidenceModal.tsx` | ~260 | **Global Localization** | **Retain** | Sets currency/paper/tax defaults without wiping documents. |
| `CareerSuiteModal.tsx` | 1,891 | **Career Add-On** | **Retain (Lazy)** | Career test, job search, tracker, interview prep (now using fast Gemini model). |
| `FreeCVToolsModal.tsx` | ~450 | **Page 6 / Free Tools** | **Retain** | Skills & Summary generators. |
| `LinkedinImportModal.tsx` | ~320 | **Page 6 Import** | **Retain** | Paste/import profile into CV Builder. |
| `SignatureModal.tsx` | ~300 | **Shared E-Signature** | **Retain & Share** | Reuse across Word, PDF Studio, Letters, Invoices with clear ordinary e-signature disclosure. |
| `CustomSelect.tsx` & `MonthYearPicker.tsx` | ~250 | **Shared UI Primitives** | **Retain** | Move into `src/components/ui/`. |
| `ErrorBoundary.tsx` | 102 | **Global Resilience** | **Retain** | Wraps entire app root. |

## 2. New Pages & Modules to Build (Not Yet Present)
1. **Global App Shell (`AppShell.tsx`)** — Collapsible left sidebar, global top bar (workspace switcher, breadcrumbs, `Ctrl+K` search, Create New menu, upgrade badge, notifications, user menu), theme toggle (Light/Dark).
2. **Page 13 — Sharing & Collaboration (`/app/shared` + `ShareDocumentModal`)** — Expiring links, optional password, Viewer/Editor permissions, allow-download toggle, invitations & comments.
3. **Page 16 — Business Workspace (`/app/workspaces/:workspaceId`)** — Organization profile, brand logo/colors, member roles, shared docs, document numbering, billing, activity log.
4. **Page 19 — Internal Administration Dashboard (`/admin`)** — MFA-enforced RBAC, overview metrics, user/workspace inspection, template moderation, AI cost/usage logs, payments/refunds, support tickets, audit logs, system health.
5. **Tiptap / ProseMirror Word Engine (`src/features/word-editor/`)** — True paginated Word-class editor with 5-zone desktop layout + compact mobile dock.
