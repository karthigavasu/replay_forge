-- Read-only compatibility check. Run before either migration in Supabase SQL Editor.
-- Review every returned row; this script does not make any changes.

select n.nspname as schema_name,
       pg_get_userbyid(n.nspowner) as schema_owner,
       has_schema_privilege(current_user, n.oid, 'CREATE') as current_role_can_create
from pg_namespace n
where n.nspname = 'replayforge_private';

select n.nspname as schema_name, c.relname as object_name,
       case c.relkind when 'r' then 'table' when 'p' then 'partitioned table' else c.relkind::text end as object_type,
       c.relrowsecurity as rls_enabled
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname in (
    'workspaces', 'workspace_memberships', 'investigations', 'investigation_runs',
    'browser_replays', 'evidence_artifacts', 'ai_diagnoses', 'fix_suggestions',
    'test_runs', 'audit_events'
  )
order by c.relname;

select expected.signature,
       to_regprocedure(expected.signature) as existing_function
from (values
  ('replayforge_private.has_workspace_role(uuid,text[])'),
  ('replayforge_private.workspace_is_active(uuid)'),
  ('replayforge_private.can_access_evidence_object(text,text[])'),
  ('replayforge_private.touch_updated_at()'),
  ('replayforge_private.create_workspace_owner_membership()'),
  ('replayforge_private.log_investigation_audit_event()'),
  ('replayforge_private.log_workspace_archive_event()')
) as expected(signature)
where to_regprocedure(expected.signature) is not null;

select t.tgname as existing_trigger, n.nspname as schema_name, c.relname as table_name
from pg_trigger t
join pg_class c on c.oid = t.tgrelid
join pg_namespace n on n.oid = c.relnamespace
where not t.tgisinternal
  and (
    t.tgname in (
      'workspaces_owner_membership_after_insert',
      'investigations_audit_after_insert_update_delete',
      'workspaces_audit_after_archive'
    )
    or t.tgname in (
      'workspaces_touch_updated_at', 'workspace_memberships_touch_updated_at',
      'investigations_touch_updated_at', 'investigation_runs_touch_updated_at',
      'browser_replays_touch_updated_at', 'evidence_artifacts_touch_updated_at',
      'ai_diagnoses_touch_updated_at', 'fix_suggestions_touch_updated_at',
      'test_runs_touch_updated_at'
    )
  )
order by n.nspname, c.relname, t.tgname;

select schemaname, tablename, policyname, cmd
from pg_policies
where (schemaname = 'public' and policyname in (
  'workspaces_read_member', 'workspaces_create_owner', 'workspaces_update_admin',
  'memberships_read_member', 'memberships_add_admin', 'memberships_update_admin',
  'memberships_remove_admin', 'investigations_read_member', 'investigations_create_editor',
  'investigations_update_editor', 'investigations_delete_admin', 'runs_read_member',
  'replays_read_member', 'artifacts_read_member', 'artifacts_create_editor',
  'artifacts_delete_editor', 'diagnoses_read_member', 'suggestions_read_member',
  'test_runs_read_member', 'audit_read_admin'
)) or (schemaname = 'storage' and tablename = 'objects' and policyname in (
  'evidence_storage_read_members', 'evidence_storage_upload_editors', 'evidence_storage_delete_editors'
))
order by schemaname, tablename, policyname;

select id, name, public, file_size_limit, allowed_mime_types
from storage.buckets
where id = 'replayforge-evidence';
