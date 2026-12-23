begin;

create function replayforge_private.has_workspace_role(target_workspace uuid, allowed_roles text[])
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.workspace_memberships membership
    where membership.workspace_id = target_workspace
      and membership.user_id = (select auth.uid())
      and membership.role = any (allowed_roles)
  );
$$;
revoke all on function replayforge_private.has_workspace_role(uuid, text[]) from public;
grant execute on function replayforge_private.has_workspace_role(uuid, text[]) to authenticated;

create function replayforge_private.workspace_is_active(target_workspace uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.workspaces workspace
    where workspace.id = target_workspace and workspace.deleted_at is null
      and exists (
        select 1 from public.workspace_memberships membership
        where membership.workspace_id = workspace.id and membership.user_id = (select auth.uid())
      )
  );
$$;
revoke all on function replayforge_private.workspace_is_active(uuid) from public;
grant execute on function replayforge_private.workspace_is_active(uuid) to authenticated;

create function replayforge_private.can_access_evidence_object(object_name text, allowed_roles text[])
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.evidence_artifacts artifact
    where artifact.object_path = object_name
      and artifact.workspace_id::text = split_part(object_name, '/', 1)
      and artifact.investigation_id::text = split_part(object_name, '/', 2)
      and artifact.id::text = split_part(object_name, '/', 3)
      and array_length(storage.foldername(object_name), 1) = 3
      and replayforge_private.workspace_is_active(artifact.workspace_id)
      and replayforge_private.has_workspace_role(artifact.workspace_id, allowed_roles)
  );
$$;
revoke all on function replayforge_private.can_access_evidence_object(text, text[]) from public;
grant execute on function replayforge_private.can_access_evidence_object(text, text[]) to authenticated;

create function replayforge_private.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function replayforge_private.touch_updated_at() from public;

create function replayforge_private.create_workspace_owner_membership()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.workspace_memberships(workspace_id, user_id, role)
  values (new.id, new.created_by, 'owner');
  return new;
end;
$$;
revoke all on function replayforge_private.create_workspace_owner_membership() from public;

create function replayforge_private.log_investigation_audit_event()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  event_workspace uuid;
  event_id uuid;
  event_action text;
  event_metadata jsonb;
begin
  if tg_op = 'DELETE' then
    event_workspace := old.workspace_id;
    event_id := old.id;
    event_action := 'deleted';
    event_metadata := jsonb_build_object('title', old.title, 'status', old.status);
  elsif tg_op = 'INSERT' then
    event_workspace := new.workspace_id;
    event_id := new.id;
    event_action := 'created';
    event_metadata := jsonb_build_object('title', new.title, 'status', new.status);
  else
    event_workspace := new.workspace_id;
    event_id := new.id;
    event_action := 'updated';
    event_metadata := jsonb_build_object('status', new.status);
  end if;
  insert into public.audit_events(workspace_id, actor_id, record_type, record_id, action, metadata)
  values (event_workspace, (select auth.uid()), 'investigation', event_id, event_action, event_metadata);
  if tg_op = 'DELETE' then return old; else return new; end if;
end;
$$;
revoke all on function replayforge_private.log_investigation_audit_event() from public;

create function replayforge_private.log_workspace_archive_event()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.audit_events(workspace_id, actor_id, record_type, record_id, action, metadata)
  values (new.id, (select auth.uid()), 'workspace', new.id, 'archived', jsonb_build_object('name', new.name));
  return new;
end;
$$;
revoke all on function replayforge_private.log_workspace_archive_event() from public;

create trigger workspaces_owner_membership_after_insert after insert on public.workspaces
for each row execute function replayforge_private.create_workspace_owner_membership();

do $$
declare table_name text;
begin
  foreach table_name in array array[
    'workspaces', 'workspace_memberships', 'investigations', 'investigation_runs',
    'browser_replays', 'evidence_artifacts', 'ai_diagnoses', 'fix_suggestions', 'test_runs'
  ] loop
    execute format('create trigger %I_touch_updated_at before update on public.%I for each row execute function replayforge_private.touch_updated_at()', table_name, table_name);
  end loop;
end;
$$;
create trigger investigations_audit_after_insert_update_delete
after insert or update or delete on public.investigations
for each row execute function replayforge_private.log_investigation_audit_event();
create trigger workspaces_audit_after_archive
after update of deleted_at on public.workspaces
for each row when (old.deleted_at is null and new.deleted_at is not null)
execute function replayforge_private.log_workspace_archive_event();

alter table public.workspaces enable row level security;
alter table public.workspace_memberships enable row level security;
alter table public.investigations enable row level security;
alter table public.investigation_runs enable row level security;
alter table public.browser_replays enable row level security;
alter table public.evidence_artifacts enable row level security;
alter table public.ai_diagnoses enable row level security;
alter table public.fix_suggestions enable row level security;
alter table public.test_runs enable row level security;
alter table public.audit_events enable row level security;

create policy workspaces_read_member on public.workspaces for select to authenticated
using (deleted_at is null and replayforge_private.has_workspace_role(id, array['owner', 'admin', 'member', 'viewer']));
create policy workspaces_create_owner on public.workspaces for insert to authenticated
with check (created_by = (select auth.uid()));
create policy workspaces_update_admin on public.workspaces for update to authenticated
using (deleted_at is null and replayforge_private.has_workspace_role(id, array['owner', 'admin']))
with check (replayforge_private.has_workspace_role(id, array['owner', 'admin']));

create policy memberships_read_member on public.workspace_memberships for select to authenticated
using (replayforge_private.workspace_is_active(workspace_id) and replayforge_private.has_workspace_role(workspace_id, array['owner', 'admin', 'member', 'viewer']));
create policy memberships_add_admin on public.workspace_memberships for insert to authenticated
with check (role in ('admin', 'member', 'viewer') and replayforge_private.workspace_is_active(workspace_id) and replayforge_private.has_workspace_role(workspace_id, array['owner', 'admin']));
create policy memberships_update_admin on public.workspace_memberships for update to authenticated
using (role <> 'owner' and replayforge_private.workspace_is_active(workspace_id) and replayforge_private.has_workspace_role(workspace_id, array['owner', 'admin']))
with check (role <> 'owner' and replayforge_private.workspace_is_active(workspace_id) and replayforge_private.has_workspace_role(workspace_id, array['owner', 'admin']));
create policy memberships_remove_admin on public.workspace_memberships for delete to authenticated
using (role <> 'owner' and replayforge_private.workspace_is_active(workspace_id) and replayforge_private.has_workspace_role(workspace_id, array['owner', 'admin']));

create policy investigations_read_member on public.investigations for select to authenticated
using (replayforge_private.workspace_is_active(workspace_id) and replayforge_private.has_workspace_role(workspace_id, array['owner', 'admin', 'member', 'viewer']));
create policy investigations_create_editor on public.investigations for insert to authenticated
with check (created_by = (select auth.uid()) and replayforge_private.workspace_is_active(workspace_id) and replayforge_private.has_workspace_role(workspace_id, array['owner', 'admin', 'member']));
create policy investigations_update_editor on public.investigations for update to authenticated
using (replayforge_private.workspace_is_active(workspace_id) and replayforge_private.has_workspace_role(workspace_id, array['owner', 'admin', 'member']))
with check (replayforge_private.workspace_is_active(workspace_id) and replayforge_private.has_workspace_role(workspace_id, array['owner', 'admin', 'member']));
create policy investigations_delete_admin on public.investigations for delete to authenticated
using (replayforge_private.workspace_is_active(workspace_id) and replayforge_private.has_workspace_role(workspace_id, array['owner', 'admin']));

create policy runs_read_member on public.investigation_runs for select to authenticated
using (replayforge_private.workspace_is_active(workspace_id) and replayforge_private.has_workspace_role(workspace_id, array['owner', 'admin', 'member', 'viewer']));
create policy replays_read_member on public.browser_replays for select to authenticated
using (replayforge_private.workspace_is_active(workspace_id) and replayforge_private.has_workspace_role(workspace_id, array['owner', 'admin', 'member', 'viewer']));

create policy artifacts_read_member on public.evidence_artifacts for select to authenticated
using (replayforge_private.workspace_is_active(workspace_id) and replayforge_private.has_workspace_role(workspace_id, array['owner', 'admin', 'member', 'viewer']));
create policy artifacts_create_editor on public.evidence_artifacts for insert to authenticated
with check (uploaded_by = (select auth.uid()) and replayforge_private.workspace_is_active(workspace_id) and replayforge_private.has_workspace_role(workspace_id, array['owner', 'admin', 'member']));
create policy artifacts_delete_editor on public.evidence_artifacts for delete to authenticated
using (replayforge_private.workspace_is_active(workspace_id) and replayforge_private.has_workspace_role(workspace_id, array['owner', 'admin', 'member']));

create policy diagnoses_read_member on public.ai_diagnoses for select to authenticated
using (replayforge_private.workspace_is_active(workspace_id) and replayforge_private.has_workspace_role(workspace_id, array['owner', 'admin', 'member', 'viewer']));
create policy suggestions_read_member on public.fix_suggestions for select to authenticated
using (replayforge_private.workspace_is_active(workspace_id) and replayforge_private.has_workspace_role(workspace_id, array['owner', 'admin', 'member', 'viewer']));
create policy test_runs_read_member on public.test_runs for select to authenticated
using (replayforge_private.workspace_is_active(workspace_id) and replayforge_private.has_workspace_role(workspace_id, array['owner', 'admin', 'member', 'viewer']));
create policy audit_read_admin on public.audit_events for select to authenticated
using (replayforge_private.has_workspace_role(workspace_id, array['owner', 'admin']));

revoke all on table public.workspaces, public.workspace_memberships, public.investigations,
  public.investigation_runs, public.browser_replays, public.evidence_artifacts,
  public.ai_diagnoses, public.fix_suggestions, public.test_runs, public.audit_events
from public, anon, authenticated;

grant select, insert on public.workspaces to authenticated;
grant update (name, deleted_at) on public.workspaces to authenticated;
grant select, insert, delete on public.workspace_memberships to authenticated;
grant update (role) on public.workspace_memberships to authenticated;
grant select, insert, delete on public.investigations to authenticated;
grant update (title, report, status, priority) on public.investigations to authenticated;
grant select on public.investigation_runs, public.browser_replays to authenticated;
grant select, insert, delete on public.evidence_artifacts to authenticated;
grant select on public.ai_diagnoses, public.fix_suggestions, public.test_runs, public.audit_events to authenticated;

do $$
declare
  existing_id text;
  existing_name text;
  existing_public boolean;
  existing_limit bigint;
  existing_types text[];
  required_types text[] := array['image/png', 'image/jpeg', 'image/webp', 'video/webm', 'application/zip', 'application/json', 'text/plain'];
begin
  select id, name, public, file_size_limit, allowed_mime_types
    into existing_id, existing_name, existing_public, existing_limit, existing_types
  from storage.buckets
  where id = 'replayforge-evidence' or name = 'replayforge-evidence';

  if found then
    if existing_id is distinct from 'replayforge-evidence'
       or existing_name is distinct from 'replayforge-evidence'
       or existing_public is distinct from false
       or existing_limit is distinct from 52428800
       or existing_types is distinct from required_types then
    raise exception 'Bucket replayforge-evidence already exists with unexpected settings. This migration made no changes to its settings. Review that bucket and its existing objects manually; adjust or archive it deliberately, then rerun the migration.';
    end if;
  else
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values (
      'replayforge-evidence', 'replayforge-evidence', false, 52428800,
      required_types
    );
  end if;
end;
$$;

create policy evidence_storage_read_members on storage.objects for select to authenticated
using (bucket_id = 'replayforge-evidence' and replayforge_private.can_access_evidence_object(name, array['owner', 'admin', 'member', 'viewer']));
create policy evidence_storage_upload_editors on storage.objects for insert to authenticated
with check (bucket_id = 'replayforge-evidence' and replayforge_private.can_access_evidence_object(name, array['owner', 'admin', 'member']));
create policy evidence_storage_delete_editors on storage.objects for delete to authenticated
using (bucket_id = 'replayforge-evidence' and replayforge_private.can_access_evidence_object(name, array['owner', 'admin', 'member']));

commit;
