-- Consolidated live post-migration verification. Execute this entire file once in Supabase SQL Editor.
-- Read-only: SELECTs inspect catalog/data; the DO block only raises if an assertion fails.

-- All ten tables should be present with RLS enabled.
select c.relname as table_name, c.relrowsecurity as rls_enabled
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname in (
    'workspaces', 'workspace_memberships', 'investigations', 'investigation_runs',
    'browser_replays', 'evidence_artifacts', 'ai_diagnoses', 'fix_suggestions',
    'test_runs', 'audit_events'
  )
order by c.relname;

-- List all foreign keys for inspection.
select conrelid::regclass as source_table, conname as foreign_key,
       confrelid::regclass as referenced_table, pg_get_constraintdef(oid) as definition
from pg_constraint
join pg_class c on c.oid = conrelid
join pg_namespace n on n.oid = c.relnamespace
where contype = 'f'
  and n.nspname = 'public'
  and c.relname in (
    'workspaces', 'workspace_memberships', 'investigations', 'investigation_runs',
    'browser_replays', 'evidence_artifacts', 'ai_diagnoses', 'fix_suggestions',
    'test_runs', 'audit_events'
  )
order by source_table::text, conname;

-- The authenticated role should have only the stated table privileges.
select table_name,
       has_table_privilege('authenticated', format('public.%I', table_name), 'SELECT') as can_select,
       has_table_privilege('authenticated', format('public.%I', table_name), 'INSERT') as can_insert,
       has_table_privilege('authenticated', format('public.%I', table_name), 'UPDATE') as can_update,
       has_table_privilege('authenticated', format('public.%I', table_name), 'DELETE') as can_delete
from (values
  ('workspaces'), ('workspace_memberships'), ('investigations'), ('investigation_runs'),
  ('browser_replays'), ('evidence_artifacts'), ('ai_diagnoses'), ('fix_suggestions'),
  ('test_runs'), ('audit_events')
) as expected(table_name)
order by table_name;

select has_column_privilege('authenticated', 'public.workspaces', 'name', 'UPDATE') as can_rename_workspace,
       has_column_privilege('authenticated', 'public.workspaces', 'deleted_at', 'UPDATE') as can_archive_workspace,
       has_column_privilege('authenticated', 'public.workspaces', 'created_by', 'UPDATE') as can_reassign_workspace,
       has_column_privilege('authenticated', 'public.workspace_memberships', 'role', 'UPDATE') as can_change_member_role,
       has_column_privilege('authenticated', 'public.workspace_memberships', 'user_id', 'UPDATE') as can_reassign_member,
       has_column_privilege('authenticated', 'public.investigations', 'title', 'UPDATE') as can_update_investigation,
       has_column_privilege('authenticated', 'public.investigations', 'workspace_id', 'UPDATE') as can_move_investigation;

-- All ReplayForge and evidence-storage policies should be visible here.
select schemaname, tablename, policyname, cmd, roles
from pg_policies
where (schemaname = 'public' and tablename in (
  'workspaces', 'workspace_memberships', 'investigations', 'investigation_runs',
  'browser_replays', 'evidence_artifacts', 'ai_diagnoses', 'fix_suggestions',
  'test_runs', 'audit_events'
)) or (schemaname = 'storage' and tablename = 'objects' and policyname like 'evidence_storage_%')
order by schemaname, tablename, policyname;

-- All expected triggers should be enabled.
select n.nspname as schema_name, c.relname as table_name, t.tgname as trigger_name,
       case t.tgenabled when 'D' then false else true end as enabled
from pg_trigger t
join pg_class c on c.oid = t.tgrelid
join pg_namespace n on n.oid = c.relnamespace
where not t.tgisinternal and t.tgname in (
  'workspaces_owner_membership_after_insert', 'investigations_audit_after_insert_update_delete',
  'workspaces_audit_after_archive', 'workspaces_touch_updated_at',
  'workspace_memberships_touch_updated_at', 'investigations_touch_updated_at',
  'investigation_runs_touch_updated_at', 'browser_replays_touch_updated_at',
  'evidence_artifacts_touch_updated_at', 'ai_diagnoses_touch_updated_at',
  'fix_suggestions_touch_updated_at', 'test_runs_touch_updated_at'
)
order by n.nspname, c.relname, t.tgname;

select id, name, public, file_size_limit, allowed_mime_types
from storage.buckets
where id = 'replayforge-evidence';

select has_table_privilege('authenticated', 'storage.objects', 'SELECT') as storage_can_select,
       has_table_privilege('authenticated', 'storage.objects', 'INSERT') as storage_can_insert,
       has_table_privilege('authenticated', 'storage.objects', 'DELETE') as storage_can_delete;

-- Empty data is valid; migrations never seed sample workspaces or investigations.
select (select count(*) from public.workspaces) as workspace_count,
       (select count(*) from public.investigations) as investigation_count;

do $$
declare
  expected_table_count integer := 10;
  expected_fk_count integer := 19;
  expected_trigger_count integer := 12;
  expected_policy_count integer := 20;
  table_count integer;
  rls_table_count integer;
  fk_count integer;
  trigger_count integer;
  storage_policy_count integer;
  public_policy_count integer;
  function_count integer;
  bucket_public boolean;
  bucket_limit bigint;
  bucket_types text[];
  storage_rls_enabled boolean;
  required_types text[] := array['image/png', 'image/jpeg', 'image/webp', 'video/webm', 'application/zip', 'application/json', 'text/plain'];
  table_name text;
begin
  select count(*), count(*) filter (where c.relrowsecurity)
    into table_count, rls_table_count
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relname in (
    'workspaces', 'workspace_memberships', 'investigations', 'investigation_runs',
    'browser_replays', 'evidence_artifacts', 'ai_diagnoses', 'fix_suggestions',
    'test_runs', 'audit_events'
  ) and c.relkind in ('r', 'p');
  if table_count <> expected_table_count or rls_table_count <> expected_table_count then
    raise exception 'Expected 10 tables with RLS enabled; found % tables and % with RLS', table_count, rls_table_count;
  end if;

  select count(*) into fk_count
  from pg_constraint constraint_row
  join pg_class c on c.oid = constraint_row.conrelid
  join pg_namespace n on n.oid = c.relnamespace
  where constraint_row.contype = 'f' and n.nspname = 'public'
    and c.relname in (
      'workspaces', 'workspace_memberships', 'investigations', 'investigation_runs',
      'browser_replays', 'evidence_artifacts', 'ai_diagnoses', 'fix_suggestions',
      'test_runs', 'audit_events'
    );
  if fk_count <> expected_fk_count then
    raise exception 'Expected 19 ReplayForge foreign keys; found %', fk_count;
  end if;

  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'workspaces' and column_name = 'deleted_at'
  ) then
    raise exception 'Workspaces are missing the soft-delete column';
  end if;
  if has_table_privilege('authenticated', 'public.workspaces', 'DELETE') then
    raise exception 'authenticated has hard-delete permission on workspaces';
  end if;
  if not has_column_privilege('authenticated', 'public.workspaces', 'deleted_at', 'UPDATE')
     or has_column_privilege('authenticated', 'public.workspaces', 'created_by', 'UPDATE')
     or has_column_privilege('authenticated', 'public.workspace_memberships', 'user_id', 'UPDATE')
     or has_column_privilege('authenticated', 'public.investigations', 'workspace_id', 'UPDATE') then
    raise exception 'Workspace archival or tenant-identity column privileges are incorrect';
  end if;
  if not exists (
    select 1 from pg_constraint constraint_row
    join pg_class c on c.oid = constraint_row.conrelid
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relname = 'audit_events'
      and constraint_row.conname = 'audit_events_workspace_id_fkey'
      and constraint_row.confdeltype = 'r'
  ) then
    raise exception 'Audit events must restrict physical workspace deletion';
  end if;

  foreach table_name in array array[
    'workspaces', 'workspace_memberships', 'investigations', 'investigation_runs',
    'browser_replays', 'evidence_artifacts', 'ai_diagnoses', 'fix_suggestions',
    'test_runs', 'audit_events'
  ] loop
    if not has_table_privilege('authenticated', format('public.%I', table_name), 'SELECT') then
      raise exception 'authenticated is missing SELECT on %', table_name;
    end if;
  end loop;
  foreach table_name in array array['investigation_runs', 'browser_replays', 'ai_diagnoses', 'fix_suggestions', 'test_runs'] loop
    if not has_table_privilege('authenticated', format('public.%I', table_name), 'SELECT') then
      raise exception 'authenticated is missing SELECT on %', table_name;
    end if;
    if has_table_privilege('authenticated', format('public.%I', table_name), 'INSERT')
       or has_table_privilege('authenticated', format('public.%I', table_name), 'UPDATE')
       or has_table_privilege('authenticated', format('public.%I', table_name), 'DELETE') then
      raise exception 'authenticated has a table write grant on result table %', table_name;
    end if;
  end loop;

  select count(*) into trigger_count
  from pg_trigger t
  where not t.tgisinternal and t.tgenabled <> 'D' and t.tgname in (
    'workspaces_owner_membership_after_insert', 'investigations_audit_after_insert_update_delete',
    'workspaces_audit_after_archive', 'workspaces_touch_updated_at',
    'workspace_memberships_touch_updated_at', 'investigations_touch_updated_at',
    'investigation_runs_touch_updated_at', 'browser_replays_touch_updated_at',
    'evidence_artifacts_touch_updated_at', 'ai_diagnoses_touch_updated_at',
    'fix_suggestions_touch_updated_at', 'test_runs_touch_updated_at'
  );
  if trigger_count <> expected_trigger_count then
    raise exception 'Expected 12 enabled ReplayForge triggers; found %', trigger_count;
  end if;

  select count(*) into function_count
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'replayforge_private' and p.proname in (
    'has_workspace_role', 'workspace_is_active', 'can_access_evidence_object',
    'touch_updated_at', 'create_workspace_owner_membership',
    'log_investigation_audit_event', 'log_workspace_archive_event'
  );
  if function_count <> 7 then
    raise exception 'Expected 7 private ReplayForge helper/trigger functions; found %', function_count;
  end if;

  select count(*) into public_policy_count
  from pg_policies
  where schemaname = 'public' and tablename in (
    'workspaces', 'workspace_memberships', 'investigations', 'investigation_runs',
    'browser_replays', 'evidence_artifacts', 'ai_diagnoses', 'fix_suggestions',
    'test_runs', 'audit_events'
  );
  if public_policy_count <> expected_policy_count then
    raise exception 'Expected 20 public RLS policies; found %', public_policy_count;
  end if;

  select count(*) into storage_policy_count
  from pg_policies
  where schemaname = 'storage' and tablename = 'objects'
    and policyname in ('evidence_storage_read_members', 'evidence_storage_upload_editors', 'evidence_storage_delete_editors');
  if storage_policy_count <> 3 then
    raise exception 'Expected 3 evidence Storage policies; found %', storage_policy_count;
  end if;

  select c.relrowsecurity into storage_rls_enabled
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'storage' and c.relname = 'objects';
  if storage_rls_enabled is distinct from true then
    raise exception 'RLS is not enabled on storage.objects';
  end if;
  if not has_table_privilege('authenticated', 'storage.objects', 'SELECT')
     or not has_table_privilege('authenticated', 'storage.objects', 'INSERT')
     or not has_table_privilege('authenticated', 'storage.objects', 'DELETE') then
    raise exception 'authenticated lacks required Storage table privileges';
  end if;

  select public, file_size_limit, allowed_mime_types
    into bucket_public, bucket_limit, bucket_types
  from storage.buckets where id = 'replayforge-evidence';
  if not found or bucket_public is distinct from false or bucket_limit is distinct from 52428800 or bucket_types is distinct from required_types then
    raise exception 'Evidence bucket is missing or has unexpected settings';
  end if;

  if exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename in ('investigation_runs', 'browser_replays', 'ai_diagnoses', 'fix_suggestions', 'test_runs')
      and 'authenticated' = any(roles)
      and cmd <> 'SELECT'
  ) then
    raise exception 'authenticated has a write RLS policy on a result table';
  end if;
end;
$$;
