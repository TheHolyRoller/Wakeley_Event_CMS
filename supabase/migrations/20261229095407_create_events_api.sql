create table public.editors (
  email text primary key,
  constraint editors_email_lowercase check (email = lower(email)),
  constraint editors_email_format check (email ~* '^[^@]+@[^@]+\.[^@]+$')
);

alter table public.editors enable row level security;

revoke all on table public.editors from public, anon, authenticated;

create or replace function public.is_editor()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.editors
    where email = lower(coalesce((select auth.jwt() ->> 'email'), ''))
  );
$$;

revoke all on function public.is_editor() from public, anon, authenticated;
grant execute on function public.is_editor() to authenticated;

create or replace function public.is_valid_iana_timezone(tz text)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (
    select 1
    from pg_catalog.pg_timezone_names
    where name = tz
  );
$$;

create table public.events (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users (id) on delete restrict,
  title text not null,
  type text,
  description text,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  timezone text not null default 'UTC',
  duration_minutes integer generated always as (
    floor(extract(epoch from (ends_at - starts_at)) / 60)::integer
  ) stored,
  location_name text,
  location_url text,
  image_url text,
  badge_text text,
  speaker_name text,
  speaker_description text,
  attendee_count integer not null default 0,
  recurrence text not null default 'none',
  recurrence_interval integer not null default 1,
  recurrence_until timestamptz,
  delete_at timestamptz,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint events_ends_after_starts check (ends_at > starts_at),
  constraint events_location_url_http check (
    location_url is null or location_url ~* '^https?://'
  ),
  constraint events_image_url_http check (
    image_url is null or image_url ~* '^https?://'
  ),
  constraint events_badge_text_len check (
    badge_text is null or char_length(badge_text) <= 40
  ),
  constraint events_attendee_count_nonnegative check (attendee_count >= 0),
  constraint events_recurrence_allowed check (
    recurrence in ('none', 'weekly', 'monthly', 'yearly')
  ),
  constraint events_recurrence_interval_min check (recurrence_interval >= 1),
  constraint events_recurrence_until_after_start check (
    recurrence_until is null or recurrence_until >= starts_at
  )
);

create index events_owner_idx on public.events (owner);
create index events_published_ends_at_idx on public.events (published, ends_at);
create index events_delete_at_idx on public.events (delete_at) where delete_at is not null;

create or replace function public.set_events_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.enforce_event_timezone()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not public.is_valid_iana_timezone(new.timezone) then
    raise exception 'timezone must be a valid IANA name';
  end if;
  return new;
end;
$$;

create trigger events_set_updated_at
before update on public.events
for each row
execute function public.set_events_updated_at();

create trigger events_enforce_timezone
before insert or update on public.events
for each row
execute function public.enforce_event_timezone();

alter table public.events enable row level security;

create policy events_select_published
on public.events
for select
to anon, authenticated
using (published = true);

create policy events_select_editor_own
on public.events
for select
to authenticated
using (
  (select public.is_editor())
  and owner = (select auth.uid())
);

create policy events_insert_editor_own
on public.events
for insert
to authenticated
with check (
  (select public.is_editor())
  and owner = (select auth.uid())
);

create policy events_update_editor_own
on public.events
for update
to authenticated
using (
  (select public.is_editor())
  and owner = (select auth.uid())
)
with check (
  (select public.is_editor())
  and owner = (select auth.uid())
);

create policy events_delete_editor_own
on public.events
for delete
to authenticated
using (
  (select public.is_editor())
  and owner = (select auth.uid())
);

revoke all on table public.events from public, anon, authenticated;
grant select on table public.events to anon;
grant select, insert, update, delete on table public.events to authenticated;

create or replace function public.event_occurrence_start(
  p_starts_at timestamptz,
  p_timezone text,
  p_recurrence text,
  p_interval integer,
  p_n integer
)
returns timestamptz
language sql
immutable
set search_path = ''
as $$
  select case
    when p_n = 0 or p_recurrence = 'none' then p_starts_at
    else (
      (
        (p_starts_at at time zone p_timezone)
        + case p_recurrence
            when 'weekly' then make_interval(weeks => p_n * p_interval)
            when 'monthly' then make_interval(months => p_n * p_interval)
            when 'yearly' then make_interval(years => p_n * p_interval)
          end
      ) at time zone p_timezone
    )
  end;
$$;

create or replace function public.next_event_window(
  p_starts_at timestamptz,
  p_ends_at timestamptz,
  p_timezone text,
  p_recurrence text,
  p_interval integer,
  p_recurrence_until timestamptz,
  p_now timestamptz default now()
)
returns table (next_start timestamptz, next_end timestamptz)
language plpgsql
stable
set search_path = ''
as $$
declare
  v_duration interval := p_ends_at - p_starts_at;
  v_n integer := 0;
  v_start timestamptz;
  v_end timestamptz;
begin
  if p_recurrence = 'none' then
    if p_ends_at > p_now then
      next_start := p_starts_at;
      next_end := p_ends_at;
      return next;
    end if;
    return;
  end if;

  loop
    v_start := public.event_occurrence_start(
      p_starts_at, p_timezone, p_recurrence, p_interval, v_n
    );
    v_end := v_start + v_duration;

    if p_recurrence_until is not null and v_start > p_recurrence_until then
      return;
    end if;

    if v_end > p_now then
      next_start := v_start;
      next_end := v_end;
      return next;
    end if;

    v_n := v_n + 1;
    if v_n > 10000 then
      return;
    end if;
  end loop;
end;
$$;

revoke all on function public.is_valid_iana_timezone(text) from public, anon, authenticated;
revoke all on function public.set_events_updated_at() from public, anon, authenticated;
revoke all on function public.enforce_event_timezone() from public, anon, authenticated;
revoke all on function public.event_occurrence_start(timestamptz, text, text, integer, integer) from public;
revoke all on function public.next_event_window(timestamptz, timestamptz, text, text, integer, timestamptz, timestamptz) from public;
grant execute on function public.event_occurrence_start(timestamptz, text, text, integer, integer) to anon, authenticated;
grant execute on function public.next_event_window(timestamptz, timestamptz, text, text, integer, timestamptz, timestamptz) to anon, authenticated;

create view public.upcoming_events
with (security_invoker = true) as
select
  e.*,
  w.next_start,
  w.next_end
from public.events e
cross join lateral public.next_event_window(
  e.starts_at,
  e.ends_at,
  e.timezone,
  e.recurrence,
  e.recurrence_interval,
  e.recurrence_until
) w;

revoke all on table public.upcoming_events from public, anon, authenticated;
grant select on table public.upcoming_events to anon, authenticated;
