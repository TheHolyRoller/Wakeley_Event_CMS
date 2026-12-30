alter table public.prayer_requests
add column if not exists display_name text;

create or replace function public.prepare_prayer_request()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.name = nullif(btrim(coalesce(new.name, '')), '');
  new.contact = nullif(btrim(coalesce(new.contact, '')), '');
  new.request_body = btrim(coalesce(new.request_body, ''));
  new.prayed_for = nullif(btrim(coalesce(new.prayed_for, '')), '');
  new.category = nullif(btrim(coalesce(new.category, '')), '');
  new.follow_up_method = nullif(btrim(coalesce(new.follow_up_method, '')), '');
  new.visibility = coalesce(nullif(btrim(coalesce(new.visibility, '')), ''), 'pastor');
  new.wants_follow_up = coalesce(new.wants_follow_up, false);
  new.is_urgent = coalesce(new.is_urgent, false);
  new.keep_name_private = coalesce(new.keep_name_private, false);
  new.status = 'open';
  new.created_at = now();
  new.expires_at = now() + interval '30 days';
  if new.update_token is null then
    new.update_token = gen_random_uuid();
  end if;
  if new.wants_follow_up = false then
    new.contact = null;
    new.follow_up_method = null;
  end if;
  new.display_name = case
    when new.keep_name_private then null
    else new.name
  end;
  return new;
end;
$$;

grant select (
  id,
  display_name,
  request_body,
  prayed_for,
  category,
  visibility,
  is_urgent,
  keep_name_private,
  status,
  created_at,
  expires_at
) on table public.prayer_requests to anon, authenticated;

grant select (
  id,
  prayer_request_id,
  kind,
  body,
  created_at
) on table public.prayer_request_updates to anon, authenticated;

create policy prayer_requests_select_congregation
on public.prayer_requests
for select
to anon, authenticated
using (
  visibility = 'congregation'
  and expires_at > now()
);

create policy prayer_request_updates_select_congregation
on public.prayer_request_updates
for select
to anon, authenticated
using (
  exists (
    select 1
    from public.prayer_requests r
    where r.id = prayer_request_id
      and r.visibility = 'congregation'
      and r.expires_at > now()
  )
);

create policy prayer_request_updates_select_editor
on public.prayer_request_updates
for select
to authenticated
using ((select public.is_editor()));

create or replace function private.editor_prayer_request_rows()
returns table (
  id uuid,
  name text,
  contact text,
  request_body text,
  prayed_for text,
  category text,
  visibility text,
  wants_follow_up boolean,
  follow_up_method text,
  is_urgent boolean,
  keep_name_private boolean,
  status text,
  created_at timestamptz,
  expires_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    r.id,
    r.name,
    r.contact,
    r.request_body,
    r.prayed_for,
    r.category,
    r.visibility,
    r.wants_follow_up,
    r.follow_up_method,
    r.is_urgent,
    r.keep_name_private,
    r.status,
    r.created_at,
    r.expires_at
  from public.prayer_requests r
  where (select public.is_editor())
    and r.expires_at > now();
$$;

create or replace function private.editor_prayer_request_update_rows()
returns table (
  id uuid,
  prayer_request_id uuid,
  kind text,
  body text,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    u.id,
    u.prayer_request_id,
    u.kind,
    u.body,
    u.created_at
  from public.prayer_request_updates u
  join public.prayer_requests r on r.id = u.prayer_request_id
  where (select public.is_editor())
    and r.expires_at > now();
$$;

revoke all on function private.editor_prayer_request_rows() from public, anon, authenticated;
revoke all on function private.editor_prayer_request_update_rows() from public, anon, authenticated;
grant usage on schema private to authenticated;
grant execute on function private.editor_prayer_request_rows() to authenticated;
grant execute on function private.editor_prayer_request_update_rows() to authenticated;

drop view if exists public.congregation_prayer_requests;
drop view if exists public.congregation_prayer_request_updates;
drop view if exists public.editor_prayer_requests;
drop view if exists public.editor_prayer_request_updates;

create view public.congregation_prayer_requests
with (security_invoker = true, security_barrier = true)
as
select
  id,
  display_name,
  request_body,
  prayed_for,
  category,
  is_urgent,
  status,
  created_at,
  expires_at
from public.prayer_requests
where visibility = 'congregation'
  and expires_at > now();

create view public.congregation_prayer_request_updates
with (security_invoker = true, security_barrier = true)
as
select
  u.id,
  u.prayer_request_id,
  u.kind,
  u.body,
  u.created_at
from public.prayer_request_updates u
join public.prayer_requests r on r.id = u.prayer_request_id
where r.visibility = 'congregation'
  and r.expires_at > now();

create view public.editor_prayer_requests
with (security_invoker = true, security_barrier = true)
as
select *
from private.editor_prayer_request_rows();

create view public.editor_prayer_request_updates
with (security_invoker = true, security_barrier = true)
as
select *
from private.editor_prayer_request_update_rows();

revoke all on table public.congregation_prayer_requests from public, anon, authenticated;
revoke all on table public.congregation_prayer_request_updates from public, anon, authenticated;
revoke all on table public.editor_prayer_requests from public, anon, authenticated;
revoke all on table public.editor_prayer_request_updates from public, anon, authenticated;

grant select on table public.congregation_prayer_requests to anon, authenticated;
grant select on table public.congregation_prayer_request_updates to anon, authenticated;
grant select on table public.editor_prayer_requests to authenticated;
grant select on table public.editor_prayer_request_updates to authenticated;
grant select on table public.congregation_prayer_requests to service_role;
grant select on table public.congregation_prayer_request_updates to service_role;
grant select on table public.editor_prayer_requests to service_role;
grant select on table public.editor_prayer_request_updates to service_role;
