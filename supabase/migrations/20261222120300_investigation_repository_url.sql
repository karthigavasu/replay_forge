begin;

alter table public.investigations
  add column repository_url text
  check (
    repository_url is null
    or (
      repository_url ~ '^https://github\.com/[^/[:space:]]+/[^/[:space:]]+/?$'
      and length(repository_url) <= 2048
    )
  );

commit;
