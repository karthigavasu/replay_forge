begin;

alter table public.investigations
  add column if not exists repository_url text;

commit;
