-- Reports are moderation data, never public. The question's version is pinned at submission.
create table if not exists public.question_reports_v1 (
 id uuid primary key default gen_random_uuid(),
 reporter_id uuid not null references auth.users(id) on delete cascade,
 release_id text not null references public.content_releases_v2(id),
 interaction_id uuid not null,
 category text not null check(category in ('unclear','incorrect','difficulty','other')),
 comment text not null default '' check (char_length(comment)<=600),
 source text not null check(source in ('duel','presentation')),
 source_id uuid not null,
 status text not null default 'open' check(status in ('open','reviewing','resolved','dismissed')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 constraint question_reports_v1_version_fk foreign key(release_id,interaction_id)
   references public.interaction_versions_v2(release_id,interaction_id),
 constraint question_reports_v1_unique unique(reporter_id,source,source_id,category)
);
create index if not exists question_reports_v1_moderation_idx on public.question_reports_v1(status,created_at desc);
create index if not exists question_reports_v1_version_idx on public.question_reports_v1(release_id,interaction_id);
alter table public.question_reports_v1 enable row level security;
revoke all on public.question_reports_v1 from public,anon,authenticated;
grant select,insert,update,delete on public.question_reports_v1 to service_role;
-- No policies: only trusted service-role API can read/write reports.
