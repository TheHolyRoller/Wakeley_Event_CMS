drop policy if exists prayer_requests_select_congregation on public.prayer_requests;
drop policy if exists prayer_requests_select_editor on public.prayer_requests;
drop policy if exists prayer_request_updates_select_congregation on public.prayer_request_updates;
drop policy if exists prayer_request_updates_select_editor on public.prayer_request_updates;

create policy prayer_requests_select_anon_congregation
on public.prayer_requests
for select
to anon
using (
  visibility = 'congregation'
  and expires_at > now()
);

create policy prayer_requests_select_authenticated
on public.prayer_requests
for select
to authenticated
using (
  (select public.is_editor())
  or (
    visibility = 'congregation'
    and expires_at > now()
  )
);

create policy prayer_request_updates_select_anon_congregation
on public.prayer_request_updates
for select
to anon
using (
  exists (
    select 1
    from public.prayer_requests r
    where r.id = prayer_request_id
      and r.visibility = 'congregation'
      and r.expires_at > now()
  )
);

create policy prayer_request_updates_select_authenticated
on public.prayer_request_updates
for select
to authenticated
using (
  (select public.is_editor())
  or exists (
    select 1
    from public.prayer_requests r
    where r.id = prayer_request_id
      and r.visibility = 'congregation'
      and r.expires_at > now()
  )
);
