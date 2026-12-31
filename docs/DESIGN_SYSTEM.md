# SWEETO DOCs — Design System & Interaction Tokens (Phase 1 Spec)

## 1. Brand Identity & Color Tokens (Light & Dark Modes)
SWEETO DOCs combines editorial clarity (Microsoft Word / Google Docs) with tactile visual control (Canva / Adobe Acrobat) under a Deep Midnight Navy + Cobalt Blue identity.

| Token | Light Mode | Dark Mode | Usage |
| :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#F4F8FF` | `#081121` | Workspace & editor backdrop behind A4/Letter sheets |
| `--bg-surface` | `#FFFFFF` | `#0F1C33` | Cards, panels, modals, toolbars |
| `--bg-subtle` | `#EEF4FF` | `#162642` | Secondary pills, hover surfaces, sidebar active wash |
| `--text-primary` | `#071738` | `#F1F5F9` | Headings, active labels, primary body |
| `--text-secondary` | `#475569` | `#94A3B8` | Descriptions, metadata, timestamps |
| `--brand-navy` | `#071738` | `#0B2351` | Primary brand chrome, high-emphasis buttons |
| `--brand-blue` | `#2563EB` | `#3B82F6` | Active tools, links, focus rings, primary CTAs |
| `--border-default` | `#DBEAFE` | `#1E355C` | Hairline dividers, card strokes |
| `--status-success` | `#059669` | `#10B981` | Saved status, PAID stamp, compliance pass |
| `--status-warning` | `#D97706` | `#F59E0B` | Offline draft, quota nearing, partial OCR |
| `--status-danger` | `#DC2626` | `#EF4444` | Destructive delete, failed upload, quota exceeded |

## 2. Typography Scale
- **Display / Editorial Serif:** `Fraunces` (landing headlines, document studio titles)
- **UI Sans:** `Plus Jakarta Sans` (navigation, buttons, forms, panels — clean FR/EN accents)
- **Monospace:** `IBM Plex Mono` (page counts, zoom `%`, invoice totals, FCFA amounts, file sizes)
- **Scale:** `xs` 11px · `sm` 12–13px · `base` 14px · `lg` 16–18px · `xl` 20–24px · `display` 32–48px.

## 3. Exact Shell & Studio Dimensions
| Zone | Desktop (`>=1024px`) | Tablet (`768px–1023px`) | Mobile (`<768px`) |
| :--- | :--- | :--- | :--- |
| **Global App Sidebar** | `248px` expanded / `68px` collapsed | Slide-over drawer `280px` | Slide-over drawer `82vw` (max `300px`) |
| **Global Top Header** | `56px` height | `52px` height | `48px` compact single row |
| **Editor Top Bar (Zone 1)** | `48px` height | `48px` height | `44px` height |
| **Word Ribbon (Zone 2)** | `40px` tabs + `44px` tools | Single scrollable `44px` bar | Single scrollable `40px` bar + `52px` bottom dock |
| **PDF Left Tools Rail** | `64px` categories + `220px` tools | Overlay drawer `260px` | `56px` bottom thumb dock + slide-over Pages drawer |
| **Contextual Right Panel** | `280px–320px` fixed collapsible | Slide-over sheet `320px` | Bottom sheet / full-screen modal |
| **Bottom Status Bar** | `30px` height | Hidden (merged into top/dock) | Hidden (merged into top/dock) |

## 4. Shared Components Contract
Every shared component lives under `src/components/ui/` (Phase 1+):
1. `FileUploadDropzone` — Drag/drop + browse, magic-byte/MIME validation, max-size guard, progress bar, retry button.
2. `DocumentCard` — Thumbnail, title, file-type badge, modified date, overflow menu (`Open`, `Rename`, `Duplicate`, `Move`, `Share`, `Download`, `Delete`).
3. `ConfirmDialog` — Required for all destructive actions (Delete, Empty Trash, Revoke Share, Delete Account).
4. `SaveStatusBadge` — Explicit states: `Saved`, `Saving...`, `Offline draft`, `Sync failed (Retry)`.
5. `EmptyState` / `ErrorState` / `LoadingSkeleton` — Mandatory on all 19 pages.
6. `ToastQueue` — `success`, `error`, `warning`, `info` with dismiss & action link.
7. `UpgradePromptModal` — Shows exact plan limits matching backend entitlements.

## 5. Mandatory Interaction Rules
- Destructive actions always require confirmation or reversible **Trash** (`deleted_at` soft delete).
- Autosave persists every change and exposes explicit save state; never discard unsaved changes silently.
- Interface language (`FR`/`EN`) is strictly decoupled from document content language.
- Keyboard shortcuts: `Ctrl/Cmd+S` (Save), `Ctrl/Cmd+Z` / `Ctrl/Cmd+Y` (Undo/Redo), `Ctrl/Cmd+F` (Find), `Ctrl/Cmd+K` (Global Search), `Esc` (Close dialog/panel).
