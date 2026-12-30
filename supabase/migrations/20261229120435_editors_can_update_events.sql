drop policy if exists events_select_authenticated on public.events;

create policy events_select_authenticated
on public.events
for select
to authenticated
using (
  published = true
  or (select public.is_editor())
);

drop policy if exists events_update_editor_own on public.events;

create policy events_update_editor
on public.events
for update
to authenticated
using ((select public.is_editor()))
with check ((select public.is_editor()));

revoke update on table public.events from authenticated;

grant update (
  title,
  type,
  description,
  starts_at,
  ends_at,
  timezone,
  location_name,
  location_url,
  image_url,
  badge_text,
  speaker_name,
  speaker_description,
  attendee_count,
  recurrence,
  recurrence_interval,
  recurrence_until,
  delete_at,
  published
) on table public.events to authenticated;
