-- SWEETO DOCs — Supabase Postgres Schema
-- Paste and run this once in your Supabase Dashboard -> SQL Editor.

create table if not exists public.sweeto_users (
  id text primary key,
  email text not null unique,
  display_name text not null,
  password_hash text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.sweeto_sessions (
  token_hash text primary key,
  user_id text not null references public.sweeto_users(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_reason text,
  revoked_at timestamptz
);

create index if not exists idx_sweeto_sessions_user_id
  on public.sweeto_sessions (user_id);

create index if not exists idx_sweeto_sessions_expires_at
  on public.sweeto_sessions (expires_at);

create table if not exists public.sweeto_workspaces (
  user_id text primary key references public.sweeto_users(id) on delete cascade,
  updated_at timestamptz not null default now(),
  snapshot jsonb not null
);

create table if not exists public.sweeto_community_templates (
  id text primary key,
  kind text not null check (kind in ('cv', 'letter')),
  created_at timestamptz not null default now(),
  created_by_id text not null,
  owner_token_hash text not null,
  payload jsonb not null
);

create index if not exists idx_sweeto_community_templates_created_at
  on public.sweeto_community_templates (created_at desc);

-- Enable Row Level Security so public/anon client keys cannot read or write these tables directly.
-- The SWEETO DOCs Express backend accesses them server-side using SUPABASE_SECRET_KEY.
alter table public.sweeto_users enable row level security;
alter table public.sweeto_sessions enable row level security;
alter table public.sweeto_workspaces enable row level security;
alter table public.sweeto_community_templates enable row level security;
