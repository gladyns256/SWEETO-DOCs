# SWEETO DOCs — Database Design

## Stage 1 Baseline (`supabase/schema.sql`)
Currently defines 4 RLS-enabled tables accessed server-side via `SUPABASE_SECRET_KEY`:
- `sweeto_users`
- `sweeto_sessions`
- `sweeto_workspaces`
- `sweeto_community_templates`

> **Pre-launch Requirement:** `supabase/schema.sql` must be executed in Supabase SQL Editor before any production traffic so Vercel never falls back to ephemeral `/tmp` storage.

## Stage 2 Target Normalized Schema (Pre-Launch Redesign)
Because SWEETO DOCs has zero legacy customers, Stage 2 will replace flat workspace JSON blobs with normalized relational tables protected by strict Postgres RLS:

1. **Identity & Accounts**
   - `profiles` (`id uuid primary key references auth.users`, `display_name`, `locale`, `country_code`, `default_currency`, `phone`, `storage_used_bytes`, `created_at`)
   - `user_devices` (active session tracking & revocation)
2. **Business Workspaces & RBAC**
   - `workspaces` (`id`, `name`, `slug`, `owner_id`, `brand_logo_path`, `brand_colors`, `created_at`)
   - `workspace_members` (`workspace_id`, `user_id`, `role` in `owner|admin|editor|reviewer|viewer`)
3. **Documents & Versioning**
   - `documents` (`id`, `owner_id`, `workspace_id`, `kind` in `word|cv|letter|invoice|pdf|photo`, `title`, `language`, `content_json`, `storage_path`, `version`, `locked_by`, `updated_at`, `deleted_at`)
   - `document_versions` (`id`, `document_id`, `version_number`, `content_json`, `created_by`, `created_at`)
   - `document_shares` (`id`, `document_id`, `token_hash`, `permission` in `view|comment|edit`, `password_hash`, `expires_at`)
   - `document_comments` (`id`, `document_id`, `author_id`, `anchor`, `body`, `resolved_at`)
4. **Unified Template Engine**
   - `templates` (`id`, `category`, `kind`, `title_fr`, `title_en`, `languages`, `paper_sizes`, `schema_json`, `preview_url`, `tier`, `status`, `author_id`)
   - `template_favorites` (`user_id`, `template_id`)
5. **Billing, AI Metering & Administration**
   - `plans`, `subscriptions`, `payments` (idempotent provider reference + webhook payload), `entitlements`
   - `ai_usage_logs` (`user_id`, `provider`, `model`, `endpoint`, `tokens_in`, `tokens_out`, `status`, `created_at`)
   - `audit_logs` (immutable admin & security event log)
   - `support_tickets`
