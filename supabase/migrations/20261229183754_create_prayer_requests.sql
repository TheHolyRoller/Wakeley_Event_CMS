create table public.prayer_requests (
  id uuid primary key default gen_random_uuid(),
  name text,
  contact text,
  request_body text not null,
  prayed_for text,
  category text,
  visibility text not null default 'pastor',
  wants_follow_up boolean not null default false,
  follow_up_method text,
  is_urgent boolean not null default false,
  keep_name_private boolean not null default false,
  status text not null default 'open',
  update_token uuid not null default gen_random_uuid(),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '30 days'),
  constraint prayer_requests_name_len check (
    name is null or char_length(name) between 1 and 120
  ),
  constraint prayer_requests_contact_len check (
    contact is null or char_length(contact) between 3 and 200
  ),
  constraint prayer_requests_contact_format check (
    contact is null
    or contact ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
    or contact ~ '^[+0-9][0-9[:space:]().-]{6,}$'
  ),
  constraint prayer_requests_body_len check (
    char_length(request_body) between 1 and 4000
  ),
  constraint prayer_requests_prayed_for_allowed check (
    prayed_for is null
    or prayed_for in ('myself', 'family', 'friend', 'other')
  ),
  constraint prayer_requests_category_allowed check (
    category is null
    or category in (
      'health',
      'family',
      'grief',
      'finances',
      'work_school',
      'guidance',
      'thanksgiving',
      'other'
    )
  ),
  constraint prayer_requests_visibility_allowed check (
    visibility in ('pastor', 'prayer_team', 'congregation')
  ),
  constraint prayer_requests_follow_up_method_allowed check (
    follow_up_method is null
    or follow_up_method in ('email', 'phone')
  ),
  constraint prayer_requests_follow_up_requires_contact check (
    (
      wants_follow_up = false
      and contact is null
      and follow_up_method is null
    )
    or (
      wants_follow_up = true
      and contact is not null
      and follow_up_method is not null
    )
  ),
  constraint prayer_requests_follow_up_contact_matches_method check (
    wants_follow_up = false
    or (
      follow_up_method = 'email'
      and contact ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
    )
    or (
      follow_up_method = 'phone'
      and contact ~ '^[+0-9][0-9[:space:]().-]{6,}$'
    )
  ),
  constraint prayer_requests_status_allowed check (
    status in ('open', 'in_progress', 'answered')
  ),
  constraint prayer_requests_expires_after_created check (expires_at > created_at)
);

create unique index prayer_requests_update_token_idx
  on public.prayer_requests (update_token);
create index prayer_requests_expires_at_idx
  on public.prayer_requests (expires_at);
create index prayer_requests_visibility_expires_at_idx
  on public.prayer_requests (visibility, expires_at);
create index prayer_requests_urgent_created_at_idx
  on public.prayer_requests (is_urgent desc, created_at desc);

create table public.prayer_request_updates (
  id uuid primary key default gen_random_uuid(),
  prayer_request_id uuid not null references public.prayer_requests (id) on delete cascade,
  kind text not null,
  body text not null,
  update_token uuid,
  created_at timestamptz not null default now(),
  constraint prayer_request_updates_kind_allowed check (
    kind in ('progress', 'answered')
  ),
  constraint prayer_request_updates_body_len check (
    char_length(body) between 1 and 2000
  )
);

create index prayer_request_updates_request_id_idx
  on public.prayer_request_updates (prayer_request_id, created_at);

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
  return new;
end;
$$;

create trigger prayer_requests_prepare
before insert on public.prayer_requests
for each row
execute function public.prepare_prayer_request();

create schema if not exists private;

revoke all on schema private from public, anon, authenticated;

create or replace function private.enforce_prayer_request_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  parent public.prayer_requests%rowtype;
  editor boolean;
begin
  new.body = btrim(coalesce(new.body, ''));
  new.kind = btrim(coalesce(new.kind, ''));
  new.created_at = now();

  select *
  into parent
  from public.prayer_requests
  where id = new.prayer_request_id;

  if not found then
    raise exception 'prayer request not found';
  end if;

  if parent.expires_at <= now() then
    raise exception 'prayer request has expired';
  end if;

  editor = public.is_editor();

  if editor is not true then
    if new.update_token is null or new.update_token <> parent.update_token then
      raise exception 'update token is invalid';
    end if;
  end if;

  new.update_token = null;

  if new.kind = 'answered' then
    update public.prayer_requests
    set status = 'answered'
    where id = parent.id;
  elsif parent.status = 'open' then
    update public.prayer_requests
    set status = 'in_progress'
    where id = parent.id;
  end if;

  return new;
end;
$$;

create trigger prayer_request_updates_enforce
before insert on public.prayer_request_updates
for each row
execute function private.enforce_prayer_request_update();

alter table public.prayer_requests enable row level security;
alter table public.prayer_request_updates enable row level security;

revoke all on table public.prayer_requests from public, anon, authenticated;
revoke all on table public.prayer_request_updates from public, anon, authenticated;

grant insert (
  id,
  name,
  contact,
  request_body,
  prayed_for,
  category,
  visibility,
  wants_follow_up,
  follow_up_method,
  is_urgent,
  keep_name_private,
  update_token
) on table public.prayer_requests to anon, authenticated;

grant select (id, status) on table public.prayer_requests to authenticated;
grant update (status) on table public.prayer_requests to authenticated;

grant insert (
  prayer_request_id,
  kind,
  body,
  update_token
) on table public.prayer_request_updates to anon, authenticated;

grant select, insert, update, delete on table public.prayer_requests to service_role;
grant select, insert, update, delete on table public.prayer_request_updates to service_role;

create policy prayer_requests_insert_public
on public.prayer_requests
for insert
to anon, authenticated
with check (
  visibility in ('pastor', 'prayer_team', 'congregation')
  and char_length(request_body) between 1 and 4000
  and status = 'open'
);

create policy prayer_requests_select_editor
on public.prayer_requests
for select
to authenticated
using ((select public.is_editor()));

create policy prayer_requests_update_editor
on public.prayer_requests
for update
to authenticated
using ((select public.is_editor()))
with check ((select public.is_editor()));

create policy prayer_request_updates_insert_public
on public.prayer_request_updates
for insert
to anon, authenticated
with check (
  kind in ('progress', 'answered')
  and char_length(body) between 1 and 2000
);

create view public.congregation_prayer_requests
with (security_barrier = true)
as
select
  id,
  case
    when keep_name_private then null
    else name
  end as display_name,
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
with (security_barrier = true)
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
with (security_barrier = true)
as
select
  id,
  name,
  contact,
  request_body,
  prayed_for,
  category,
  visibility,
  wants_follow_up,
  follow_up_method,
  is_urgent,
  keep_name_private,
  status,
  created_at,
  expires_at
from public.prayer_requests
where (select public.is_editor())
  and expires_at > now();

create view public.editor_prayer_request_updates
with (security_barrier = true)
as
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

revoke all on function public.prepare_prayer_request() from public, anon, authenticated;
revoke all on function private.enforce_prayer_request_update() from public, anon, authenticated;

select cron.schedule(
  'delete-expired-prayer-requests',
  '15 3 * * *',
  $$delete from public.prayer_requests where expires_at < now()$$
);
