begin;

create schema replayforge_private;
revoke all on schema replayforge_private from public;
grant usage on schema replayforge_private to authenticated;

create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 1 and 120),
  created_by uuid not null references auth.users(id) on delete restrict,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.workspace_memberships (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner', 'admin', 'member', 'viewer')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);
create index workspace_memberships_user_workspace_idx on public.workspace_memberships(user_id, workspace_id);

create table public.investigations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete restrict,
  title text not null check (length(btrim(title)) between 1 and 200),
  report text not null check (length(btrim(report)) between 1 and 20000),
  status text not null default 'open' check (status in ('open', 'in_progress', 'resolved', 'archived')),
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high', 'urgent')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, id)
);
create index investigations_workspace_updated_idx on public.investigations(workspace_id, updated_at desc);
create index investigations_created_by_idx on public.investigations(created_by, created_at desc);

create table public.investigation_runs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  investigation_id uuid not null,
  requested_by uuid references auth.users(id) on delete set null,
  kind text not null check (kind in ('manual', 'browser_replay', 'diagnosis', 'verification')),
  status text not null default 'queued' check (status in ('queued', 'running', 'succeeded', 'failed', 'cancelled')),
  summary text check (summary is null or length(summary) <= 10000),
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, investigation_id, id),
  foreign key (workspace_id, investigation_id) references public.investigations(workspace_id, id) on delete cascade,
  check (finished_at is null or started_at is null or finished_at >= started_at)
);
create index investigation_runs_investigation_created_idx on public.investigation_runs(workspace_id, investigation_id, created_at desc);
create index investigation_runs_status_idx on public.investigation_runs(workspace_id, status, created_at desc);

create table public.browser_replays (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  investigation_id uuid not null,
  run_id uuid not null,
  status text not null default 'queued' check (status in ('queued', 'running', 'succeeded', 'failed', 'cancelled')),
  browser text check (browser is null or length(browser) <= 80),
  viewport jsonb not null default '{}'::jsonb check (jsonb_typeof(viewport) = 'object'),
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, investigation_id, id),
  foreign key (workspace_id, investigation_id, run_id)
    references public.investigation_runs(workspace_id, investigation_id, id) on delete cascade,
  check (finished_at is null or started_at is null or finished_at >= started_at)
);
create index browser_replays_run_created_idx on public.browser_replays(workspace_id, run_id, created_at desc);

create table public.evidence_artifacts (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  investigation_id uuid not null,
  replay_id uuid,
  uploaded_by uuid references auth.users(id) on delete set null,
  object_path text not null unique,
  file_name text not null check (length(btrim(file_name)) between 1 and 255),
  media_type text not null check (length(media_type) between 1 and 160),
  byte_size bigint not null check (byte_size > 0 and byte_size <= 52428800),
  sha256 text check (sha256 is null or sha256 ~ '^[a-f0-9]{64}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, investigation_id, id),
  foreign key (workspace_id, investigation_id) references public.investigations(workspace_id, id) on delete cascade,
  foreign key (workspace_id, investigation_id, replay_id)
    references public.browser_replays(workspace_id, investigation_id, id) on delete cascade,
  check (object_path = workspace_id::text || '/' || investigation_id::text || '/' || id::text || '/' || file_name)
);
create index evidence_artifacts_investigation_created_idx on public.evidence_artifacts(workspace_id, investigation_id, created_at desc);

create table public.ai_diagnoses (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  investigation_id uuid not null,
  run_id uuid not null,
  provider text not null check (length(provider) between 1 and 100),
  model text not null check (length(model) between 1 and 160),
  status text not null default 'queued' check (status in ('queued', 'running', 'succeeded', 'failed')),
  summary text check (summary is null or length(summary) <= 20000),
  details jsonb not null default '{}'::jsonb check (jsonb_typeof(details) = 'object'),
  confidence numeric(5,4) check (confidence is null or confidence between 0 and 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, investigation_id, id),
  unique (workspace_id, investigation_id, run_id, id),
  foreign key (workspace_id, investigation_id, run_id)
    references public.investigation_runs(workspace_id, investigation_id, id) on delete cascade
);
create index ai_diagnoses_investigation_created_idx on public.ai_diagnoses(workspace_id, investigation_id, created_at desc);

create table public.fix_suggestions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  investigation_id uuid not null,
  diagnosis_id uuid not null,
  created_by uuid references auth.users(id) on delete set null,
  title text not null check (length(btrim(title)) between 1 and 200),
  explanation text check (explanation is null or length(explanation) <= 20000),
  file_path text check (file_path is null or length(file_path) <= 1024),
  patch_text text check (patch_text is null or length(patch_text) <= 200000),
  status text not null default 'proposed' check (status in ('proposed', 'accepted', 'rejected', 'applied', 'verified')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, investigation_id, id),
  foreign key (workspace_id, investigation_id, diagnosis_id)
    references public.ai_diagnoses(workspace_id, investigation_id, id) on delete cascade
);
create index fix_suggestions_investigation_created_idx on public.fix_suggestions(workspace_id, investigation_id, created_at desc);

create table public.test_runs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  investigation_id uuid not null,
  run_id uuid not null,
  suggestion_id uuid,
  requested_by uuid references auth.users(id) on delete set null,
  status text not null default 'queued' check (status in ('queued', 'running', 'passed', 'failed', 'cancelled')),
  command text check (command is null or length(command) <= 2000),
  summary text check (summary is null or length(summary) <= 20000),
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (workspace_id, investigation_id, run_id)
    references public.investigation_runs(workspace_id, investigation_id, id) on delete cascade,
  foreign key (workspace_id, investigation_id, suggestion_id)
    references public.fix_suggestions(workspace_id, investigation_id, id) on delete restrict,
  check (finished_at is null or started_at is null or finished_at >= started_at)
);
create index test_runs_investigation_created_idx on public.test_runs(workspace_id, investigation_id, created_at desc);
create index test_runs_status_idx on public.test_runs(workspace_id, status, created_at desc);

create table public.audit_events (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete restrict,
  actor_id uuid references auth.users(id) on delete set null,
  record_type text not null check (length(record_type) between 1 and 80),
  record_id uuid not null,
  action text not null check (length(action) between 1 and 100),
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata) = 'object'),
  created_at timestamptz not null default now()
);
create index audit_events_workspace_created_idx on public.audit_events(workspace_id, created_at desc);
create index audit_events_record_idx on public.audit_events(workspace_id, record_type, record_id, created_at desc);

commit;
