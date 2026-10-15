-- Server-only administration with explicit allowlist, no self-registration.
create table if not exists public.admin_members_v1 (
 user_id uuid primary key references auth.users(id) on delete cascade,
 role text not null check (role in ('owner','admin')),
 granted_at timestamptz not null default now(),
 granted_by uuid references auth.users(id)
);
create table if not exists public.admin_audit_log_v1 (
 id bigint generated always as identity primary key,
 actor_id uuid not null references auth.users(id),
 action text not null,
 target_type text not null,
 target_id text not null,
 metadata jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now()
);
create index if not exists admin_audit_log_v1_created_idx on public.admin_audit_log_v1(created_at desc);
alter table public.admin_members_v1 enable row level security;
alter table public.admin_audit_log_v1 enable row level security;
revoke all on public.admin_members_v1,public.admin_audit_log_v1 from public,anon,authenticated;
grant select,insert,update,delete on public.admin_members_v1,public.admin_audit_log_v1 to service_role;
-- Roles are granted by operator through secured Supabase SQL Editor only.
-- No policies. Admin access is checked by the server on every request.
