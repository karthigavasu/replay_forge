begin;

-- Create a workspace using the caller identity from the verified Supabase JWT.
-- This keeps direct table writes governed by RLS while avoiding trust in a
-- browser-supplied created_by value during first-workspace provisioning.
create function public.create_workspace_for_current_user(requested_name text)
returns setof public.workspaces
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller_id uuid := (select auth.uid());
  clean_name text := btrim(requested_name);
begin
  if caller_id is null then
    raise exception 'An authenticated user is required to create a workspace.'
      using errcode = '42501';
  end if;

  if clean_name is null or length(clean_name) < 1 or length(clean_name) > 120 then
    raise exception 'Workspace name must contain between 1 and 120 characters.'
      using errcode = '22023';
  end if;

  return query
    insert into public.workspaces (name, created_by)
    values (clean_name, caller_id)
    returning *;
end;
$$;

revoke all on function public.create_workspace_for_current_user(text) from public, anon;
grant execute on function public.create_workspace_for_current_user(text) to authenticated;

commit;
